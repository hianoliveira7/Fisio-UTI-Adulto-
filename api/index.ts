import express from 'express';
import cors from 'cors';
import { GoogleGenAI, Type } from "@google/genai";

const app = express();

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cors());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Main schedule parsing endpoint
app.post('/api/parse-schedule', async (req: any, res: any) => {
  try {
    const { images, month, year, validStaffNames } = req.body;

    if (!images || !Array.isArray(images) || images.length === 0) {
      return res.status(400).json({ error: "Nenhuma imagem foi recebida para análise." });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim() === "" || apiKey === "sua_chave_gemini_aqui") {
      console.error("ERRO: GEMINI_API_KEY não configurada ou com placeholder.");
      return res.status(401).json({ 
        error: "A chave de API (GEMINI_API_KEY) não está configurada em seu ambiente ou está com o valor padrão do template ('sua_chave_gemini_aqui'). Por favor, adicione uma chave de API válida no painel de controle do Vercel (ou do AI Studio) nas variáveis de ambiente com o nome GEMINI_API_KEY." 
      });
    }

    if (!apiKey.startsWith("AIzaSy")) {
      console.error("ERRO: GEMINI_API_KEY parece não ter formato válido.");
      return res.status(401).json({
        error: `A chave de API (GEMINI_API_KEY) configurada parece estar em formato incorreto (ela começa com "${apiKey.substring(0, 6)}..."). As chaves de API oficiais do Google AI Studio normalmente iniciam com os caractéres "AIzaSy". Certifique-se de copiá-la corretamente do Google AI Studio.`
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(new Date(year, month));

    console.log(`Iniciando interpretação server-side com Gemini para ${monthName} de ${year}...`);

    let staffMappingContext = "";
    if (validStaffNames && validStaffNames.length > 0) {
      staffMappingContext = `
      LISTA OFICIAL DE FISIOTERAPEUTAS CADASTRADOS NO SISTEMA:
      ${JSON.stringify(validStaffNames)}

      REGRA CRÍTICA DE ASSOCIAÇÃO:
      Para cada nome identificado na tabela ou imagem da escala do PDF:
      - Se o nome ou o plantão for explicitamente identificado ou anotado como "EXTRA", "PLANTÃO EXTRA", "CONVIDADO" ou contiver uma menção de extra (ex: "Dr. João (Extra)", "Extra", "Dra. Ana - Extra"):
        * Você DEVE manter a indicação de Extra inserindo o sufixo " [EXTRA]" após o nome dele no array "staff" (ex: "Dr. João Silva [EXTRA]").
        * NÃO tente associar esse nome extra a nenhum fisioterapeuta da LISTA OFICIAL acima para evitar falsas associações. Ele deve ser listado como extra e não associado.
      - Se for um profissional regular (não extra):
        * Você DEVE compará-lo e associá-lo a um dos nomes da LISTA OFICIAL acima. 
        * No JSON final de saída, substitua o nome encontrado pelo NOME EXATO contido na lista oficial se houver uma correspondência viável.
        * Considere abreviações (ex: "Fco. Carvalho", "Lucas G."), apelidos, ou a omissão de sobrenomes do meio. Mapeie de forma inteligente para que o nome retornado seja igual à lista oficial.
        * Se o nome na escala não tiver qualquer similaridade plausível com nenhum profissional da lista ou você tiver certeza absoluta de que é um terceiro não cadastrado, retorne o nome lido no PDF.
      `;
    }

    const prompt = `
      Você é um assistente de inteligência artificial altamente especializado e treinado na extração e leitura detalhada e exaustiva de escalas de plantões de UTIs em PDF (representadas como imagens).
      As imagens em anexo são as páginas de um PDF contendo a escala completa de trabalho de fisioterapeutas do Hospital Geral de Palmas (HGP) - UTI Adulto para o mês inteiro de ${monthName} de ${year}.

      Sua missão é realizar uma leitura visual extremamente rigorosa, linha por linha (da esquerda para a direita) e seção por seção (do Posto 1 ao Posto 5).
      NÃO PULE OU OMITA NENHUM PROFISSIONAL E NENHUM DIA DE TRABALHO.

      ALERTA DE SEGURANÇA E PRECISÃO DETECTADO - IGNORE AS LETRAS DOS DIAS DA SEMANA:
      - ATENÇÃO: Os cabeçalhos com as letras dos dias da semana (D, S, T, Q, Q, S, S, etc.) no topo das tabelas de escalas do hospital costumam conter erros de cópia e cola de meses anteriores. 
      - Por este motivo, você DEVE IGNORAR COMPLETAMENTE as letras dos dias da semana de todas as tabelas! 
      - Baseie-se UNICAMENTE e EXCLUSIVAMENTE nos números das colunas correspondentes aos dias (1, 2, 3... até 31) impressos na linha de números.
      - A coluna de número 1 representa sempre e invariavelmente o dia 1 do mês de ${monthName} de ${year}, a coluna número 2 representa o dia 2, a coluna número 15 representa o dia 15, e assim por diante.
      - Associe cada código de plantão lido verticalmente de forma ultra-precisa ao respectivo número da coluna (1 a 31). Nunca mude, desalinhe, desloque ou atrase cronologicamente os plantões de nenhum profissional por tentar alinhar com as letras dos dias da semana! As colunas de números são a única verdade absoluta da escala.

      ATENÇÃO CRÍTICA AO POSTO 5 (MUITO IMPORTANTE - PRIORIDADE MÁXIMA):
      - O POSTO 5 (que geralmente contém as profissionais ISABELLA FONTES MILHOMEM BUENO, DANIELLE LOPES ARAÚJO, EDILEUZA VEZETIV DA SILVA SOUZA, JULIANA MAGALHAES ARAGÃO) está localizado na parte inferior da tabela. 
      - Você DEVE localizá-lo ativamente, ler todas as suas linhas (incluindo as de profissionais e a de EXTRAS) e transcrever todos os plantões com o mesmo nível de detalhe e rigor científico que fez para os postos 1, 2, 3 e 4.

      ${staffMappingContext}

      REGRAS DE EXTRAÇÃO E FORMATO COMPACTO:
      1. Transcreva cada linha de profissional ou de EXTRAS como um objeto JSON.
      2. O campo "plantoes" deve conter uma string de texto contendo todos os dias que possuem algum código de plantão preenchido na tabela, separados por vírgula no formato "dia:codigo".
         Exemplo: "1:M,2:T,5:N,9:MT,15:P"
      3. Dias sem plantões (célula em branco, "-" ou folga) devem ser totalmente omitidos da string de plantões.
      4. Sob cada posto (Posto 1, Posto 2, Posto 3, Posto 4, Posto 5), existe uma linha identificada como "EXTRAS". 
         Se houver células preenchidas na linha "EXTRAS" de qualquer um dos postos, você DEVE gerar um objeto para ele com:
         - "nome": "Extra Posto X" (substituindo X pelo número correspondente do posto, ex: "Extra Posto 1", "Extra Posto 5")
         - "is_extra": true
         - "plantoes": a lista compacta dos plantões daquela linha (ex: "3:N,15:P,20:TN")
      5. Para profissionais regulares, defina "is_extra" como false.

      LEITURA METICULOSA DAS COLUNAS:
      - Analise as colunas numeradas de 1 a 31. Certifique-se de associar corretamente cada código de plantão (M, T, N, TN, TN3, TN1, TN2, MT, P, P1, P2, P3, P4, P5, etc.) à coluna do dia exato para evitar qualquer desalinhamento cronológico.
    `;

    const imageParts = images.map((data: string) => ({
      inlineData: {
        data,
        mimeType: "image/jpeg"
      }
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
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
              nome: { type: Type.STRING },
              posto: { type: Type.INTEGER },
              is_extra: { type: Type.BOOLEAN },
              plantoes: { type: Type.STRING }
            },
            required: ["nome", "posto", "is_extra", "plantoes"]
          }
        }
      }
    });

    let cleanText = response.text || '[]';
    cleanText = cleanText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const rawResult = JSON.parse(cleanText);
    
    if (!Array.isArray(rawResult)) {
      return res.json([]);
    }

    const groupedShifts: { [key: string]: Set<string> } = {};

    function getPeriodsFromCode(code: string): ("Manhã" | "Tarde" | "Noite")[] {
      const normalized = code.toUpperCase().trim();
      if (normalized.startsWith('P')) {
        return ["Manhã", "Tarde", "Noite"];
      }
      const periods: ("Manhã" | "Tarde" | "Noite")[] = [];
      if (normalized.includes('M')) {
        periods.push("Manhã");
      }
      if (normalized.includes('T')) {
        periods.push("Tarde");
      }
      if (normalized.includes('N')) {
        periods.push("Noite");
      }
      return periods;
    }

    for (const row of rawResult) {
      if (!row || !row.plantoes) continue;
      
      let displayName = row.nome || '';
      if (row.is_extra) {
        const postoNum = row.posto ? String(row.posto).replace(/\D/g, '') : '';
        displayName = `Extra Posto ${postoNum || '1'} [EXTRA]`;
      } else if (displayName.toLowerCase().includes('extra')) {
        if (!displayName.includes('[EXTRA]')) {
          displayName = `${displayName} [EXTRA]`;
        }
      }

      const shiftParts = row.plantoes.split(',').map((p: string) => p.trim()).filter(Boolean);
      for (const shiftStr of shiftParts) {
        const parts = shiftStr.split(':');
        if (parts.length !== 2) continue;

        const day = parseInt(parts[0].trim(), 10);
        const code = parts[1].trim();

        if (isNaN(day) || day < 1 || day > 31) continue;
        if (!code) continue;

        const resolvedPeriods = getPeriodsFromCode(code);
        const dayStr = day.toString().padStart(2, '0');
        const monthStr = (month + 1).toString().padStart(2, '0');
        const dateStr = `${dayStr}/${monthStr}`;

        for (const prd of resolvedPeriods) {
          const groupKey = `${dateStr}-${prd}`;
          if (!groupedShifts[groupKey]) {
            groupedShifts[groupKey] = new Set<string>();
          }
          groupedShifts[groupKey].add(displayName);
        }
      }
    }

    const dutyShifts: any[] = [];
    let index = 0;
    Object.entries(groupedShifts).forEach(([key, staffSet]) => {
      const [date, period] = key.split('-');
      dutyShifts.push({
        id: `imported-${Date.now()}-${index++}`,
        date,
        period,
        staff: Array.from(staffSet)
      });
    });

    return res.json(dutyShifts);
  } catch (error: any) {
    console.error("Erro interno no server:", error);
    const errStr = typeof error === 'string' ? error : (error.message || JSON.stringify(error));
    
    if (errStr.includes("API_KEY_INVALID") || errStr.includes("API key not valid") || errStr.includes("INVALID_ARGUMENT")) {
      return res.status(401).json({
        error: "A chave de API do Gemini (GEMINI_API_KEY) configurada é inválida ou expirou. Por favor, acesse as variáveis de ambiente no painel do Vercel ou as Configurações de chaves/tokens, e gere uma nova chave ativa no Google AI Studio (começando obrigatoriamente por 'AIzaSy') para colar no projeto e aplicar um novo deploy."
      });
    }
    
    return res.status(500).json({ error: error?.message || "Ocorreu um erro ao processar a escala via IA." });
  }
});

export default app;
