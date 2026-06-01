
import * as pdfjsLib from 'pdfjs-dist';
// @ts-ignore - pdfjs-dist worker import for Vite
import pdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
import { GoogleGenAI, Type } from "@google/genai";
import { DutyShift } from '../types';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export async function parseSchedulePDF(file: File, month: number, year: number, validStaffNames?: string[]): Promise<DutyShift[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  
  const images: string[] = [];
  
  console.log(`Iniciando processamento de PDF com ${pdf.numPages} páginas...`);

  // Processar páginas em paralelo para maior velocidade
  const pagePromises = Array.from({ length: pdf.numPages }, (_, i) => i + 1).map(async (pageNum) => {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.5 }); // Reduzido de 2.0 para 1.5 para maior velocidade mantendo legibilidade
    
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return null;
    
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({ 
      canvasContext: context, 
      viewport,
      // @ts-ignore
      canvas: canvas
    }).promise;
    
    // Converte para JPEG com qualidade 0.8 para ser muito mais rápido e leve que PNG
    return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
  });

  const results = await Promise.all(pagePromises);
  results.forEach(img => {
    if (img) images.push(img);
  });

  return await interpretScheduleWithAI(images, month, year, validStaffNames);
}

async function interpretScheduleWithAI(images: string[], month: number, year: number, validStaffNames?: string[]): Promise<DutyShift[]> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  
  const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(year, month));
  
  console.log(`Iniciando interpretação da escala com IA (Multimodal) para ${monthName} de ${year}...`);
  console.log(`Enviando ${images.length} imagens para a IA.`);

  let staffMappingContext = "";
  if (validStaffNames && validStaffNames.length > 0) {
    staffMappingContext = `
    LISTA OFICIAL DE FISIOTERAPEUTAS CADASTRADOS NO SISTEMA:
    ${JSON.stringify(validStaffNames)}

    REGRA CRÍTICA DE ASSOCIAÇÃO:
    Para cada nome identificado na tabela ou imagem da escala do PDF:
    - Você DEVE compará-lo e associá-lo a um dos nomes da LISTA OFICIAL acima. 
    - No JSON final de saída, substitua o nome encontrado pelo NOME EXATO contido na lista oficial se houver uma correspondência viável.
    - Considere abreviações (ex: "Fco. Carvalho", "Lucas G."), apelidos, ou a omissão de sobrenomes do meio. Mapeie de forma inteligente para que o nome retornado seja igual à lista oficial.
    - Se o nome na escala não tiver qualquer similaridade plausível com nenhum profissional da lista ou você tiver certeza absoluta de que é um terceiro não cadastrado, retorne o nome lido no PDF.
    `;
  }

  const prompt = `
    Você é um assistente especializado em extrair escalas de trabalho de fisioterapeutas do Hospital Geral de Palmas (HGP) - UTI Adulto.
    As imagens em anexo são páginas de um PDF contendo a escala do mês de ${monthName} de ${year}.
    
    Sua tarefa é analisar visualmente as tabelas e converter os dados em um formato JSON estruturado.
    
    ${staffMappingContext}

    MAPEAMENTO DE CÓDIGOS DE PLANTÃO:
    - "M" ou "MT": O profissional trabalha de manhã e à tarde. Gere DUAS entradas (uma para "Manhã" e uma para "Tarde").
    - "T": O profissional trabalha à tarde. Gere UMA entrada para "Tarde".
    - "N", "TN", "TN1", "TN3": O profissional trabalha à noite. Gere UMA entrada para "Noite".
    - "P", "P1", "P3": O profissional trabalha o dia todo e parte da noite (Plantão 24h). Gere TRÊS entradas (uma para "Manhã", uma para "Tarde" e uma para "Noite").
    
    REGRAS DE EXTRAÇÃO:
    1. A escala está dividida em blocos de "POSTO 1" até "POSTO 5". Cada bloco tem uma lista de nomes.
    2. Cada linha representa um fisioterapeuta. O nome está na primeira coluna.
    3. As colunas numeradas de 1 a 31 representam os dias do mês.
    4. Identifique o nome completo do fisioterapeuta e os códigos (M, T, N, P, etc.) presentes em cada dia.
    5. O formato de saída deve ser estritamente um array de objetos JSON:
       { "date": "DD/MM", "period": "Manhã" | "Tarde" | "Noite", "staff": ["Nome do Profissional"] }
    6. O mês é ${month + 1} e o ano é ${year}. Datas devem ser DD/MM (ex: 05/${(month + 1).toString().padStart(2, '0')}).
    7. Agrupe profissionais que trabalham no mesmo dia e período no mesmo objeto JSON (o campo "staff" é um array).
    8. Ignore cabeçalhos, rodapés e legendas. Foque apenas na relação Nome x Dia x Código.
    9. Se um dia não tiver código para um profissional, não gere entrada para ele naquele dia.
  `;

  try {
    const imageParts = images.map(data => ({
      inlineData: {
        data,
        mimeType: "image/jpeg"
      }
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        { parts: [{ text: prompt }, ...imageParts] }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              date: { type: Type.STRING },
              period: { type: Type.STRING, enum: ["Manhã", "Tarde", "Noite"] },
              staff: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["date", "period", "staff"]
          }
        }
      }
    });

    let cleanText = response.text || '[]';
    cleanText = cleanText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    console.log("Resposta bruta da IA (primeiros 200 caracteres):", cleanText.substring(0, 200));
    
    const rawResult = JSON.parse(cleanText);
    
    if (!Array.isArray(rawResult)) {
      console.error("A IA não retornou um array de turnos.");
      return [];
    }

    console.log(`IA identificou ${rawResult.length} entradas de turnos.`);
    
    return rawResult.map((shift: any, index: number) => ({
      id: `imported-${Date.now()}-${index}`,
      ...shift
    })) as DutyShift[];
  } catch (error) {
    console.error("Erro ao processar resposta da IA:", error);
    return [];
  }
}
