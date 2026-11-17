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

      Sua missão é realizar uma leitura visual extremamente rigorosa, linha por linha (da esquerda para a direita) e seção por seção (do Posto 1 ao Posto 6).
      NÃO PULE OU OMITA NENHUM PROFISSIONAL E NENHUM DIA DE TRABALHO.

      ALERTA DE SEGURANÇA E PRECISÃO DETECTADO - IGNORE AS LETRAS DOS DIAS DA SEMANA:
      - ATENÇÃO: Os cabeçalhos com as letras dos dias da semana (D, S, T, Q, Q, S, S, etc.) no topo das tabelas de escalas do hospital costumam conter erros de cópia e cola de meses anteriores. 
      - Por este motivo, você DEVE IGNORAR COMPLETAMENTE as letras dos dias da semana de todas as tabelas! 
      - Baseie-se UNICAMENTE e EXCLUSIVAMENTE nos números das colunas correspondentes aos dias (1, 2, 3... até 31) impressos na linha de números.
      - A coluna de número 1 representa sempre e invariavelmente o dia 1 do mês de ${monthName} de ${year}, a coluna número 2 representa o dia 2, a coluna número 15 representa o dia 15, e assim por diante.
      - Associe cada código de plantão lido verticalmente de forma ultra-precisa ao respectivo número da coluna (1 a 31). Nunca mude, desalinhe, desloque ou atrase cronologicamente os plantões de nenhum profissional por tentar alinhar com as letras dos dias da semana! As colunas de números são a única verdade absoluta da escala.

      ATENÇÃO CRÍTICA AOS POSTOS 5 E 6 (MUITO IMPORTANTE - PRIORIDADE MÁXIMA):
      - O POSTO 5 e o POSTO 6 estão localizados na parte inferior da tabela. 
      - Você DEVE localizá-los ativamente, ler todas as suas linhas (incluindo as de profissionais e a de EXTRAS) e transcrever todos os plantões com o mesmo nível de detalhe e rigor científico que fez para os postos 1, 2, 3 e 4.

      ${staffMappingContext}

      REGRAS DE EXTRAÇÃO E FORMATO COMPACTO:
      1. Transcreva cada linha de profissional ou de EXTRAS como um objeto JSON.
      2. O campo "plantoes" deve conter uma string de texto contendo todos os dias que possuem algum código de plantão preenchido na tabela, separados por vírgula no formato "dia:codigo".
         Exemplo: "1:M,2:T,5:N,9:MT,15:P"
      3. Dias sem plantões (célula em branco, "-" ou folga) devem ser totalmente omitidos da string de plantões.
      4. Sob cada posto (Posto 1, Posto 2, Posto 3, Posto 4, Posto 5, Posto 6), existe uma linha identificada como "EXTRAS". 
         Se houver células preenchidas na linha "EXTRAS" de qualquer um dos postos, você DEVE gerar um objeto para ele com:
         - "nome": "Extra Posto X" (substituindo X pelo número correspondente do posto, ex: "Extra Posto 1", "Extra Posto 6")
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

import { readStore, writeStore, generateUuid } from './careIndicatorsStore';

// ============================================================================
// INDICADORES ASSISTENCIAIS — FISIOTERAPIA UTI (Persistência Server-Side)
// ============================================================================

app.get('/api/care-indicators/units', (_req, res) => {
  const store = readStore();
  res.json(store.units);
});

app.post('/api/care-indicators/units', (req, res) => {
  const store = readStore();
  const unit = req.body;
  if (!unit || !unit.name) {
    return res.status(400).json({ error: 'Nome da unidade é obrigatório.' });
  }
  const now = new Date().toISOString();
  const id = unit.id || unit.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || generateUuid();
  const existingIdx = store.units.findIndex((u: any) => u.id === id);
  const record = {
    id,
    name: String(unit.name).trim(),
    bed_range: unit.bed_range ? String(unit.bed_range).trim() : (existingIdx >= 0 ? store.units[existingIdx].bed_range : undefined),
    bed_count: Math.max(0, Number(unit.bed_count ?? 10) || 0),
    census_reference_shift: unit.census_reference_shift === 'Noite' ? 'Noite' : 'Manhã',
    census_reference_hour: String(unit.census_reference_hour || '08:00').trim(),
    census_consolidation_mode:
      unit.census_consolidation_mode === 'reference_shift' ? 'reference_shift' : 'daily_mean',
    is_active: unit.is_active !== false,
    created_at: existingIdx >= 0 ? store.units[existingIdx].created_at : now,
    updated_at: now,
  };
  if (existingIdx >= 0) {
    store.units[existingIdx] = record;
  } else {
    store.units.push(record);
  }
  if (req.body.actor) {
    store.auditLogs.unshift({
      id: generateUuid(),
      shift_id: null,
      action: 'UNIDADE_ATUALIZADA',
      actor_id: req.body.actor.id,
      actor_name: req.body.actor.name,
      actor_role: req.body.actor.role,
      details: `Posto "${record.name}" configurado (${record.bed_count} leitos operacionais, ref: ${record.census_reference_shift} ${record.census_reference_hour}, modo: ${record.census_consolidation_mode}, ${record.is_active ? 'Ativo' : 'Inativo'}).`,
      created_at: now,
    });
  }
  writeStore(store);
  res.json(record);
});

app.get('/api/care-indicators/permissions', (_req, res) => {
  const store = readStore();
  res.json(Object.values(store.permissions));
});

app.post('/api/care-indicators/permissions', (req, res) => {
  const { user_id, indicator_role, actor } = req.body || {};
  if (!user_id || !['FISIOTERAPEUTA', 'COORDENADOR', 'ADMINISTRADOR'].includes(indicator_role)) {
    return res.status(400).json({ error: 'Parâmetros de permissão inválidos.' });
  }
  const store = readStore();
  const now = new Date().toISOString();
  const entry = {
    user_id,
    indicator_role,
    updated_by_id: actor?.id || null,
    updated_by_name: actor?.name || null,
    updated_at: now,
  };
  store.permissions[user_id] = entry;
  if (actor) {
    store.auditLogs.unshift({
      id: generateUuid(),
      shift_id: null,
      action: 'PERMISSAO_ATUALIZADA',
      actor_id: actor.id,
      actor_name: actor.name,
      actor_role: actor.role,
      details: `Perfil de acesso no módulo alterado para ${indicator_role} (Usuário ID: ${user_id}).`,
      created_at: now,
    });
  }
  writeStore(store);
  res.json(entry);
});

app.get('/api/care-indicators/shifts', (req, res) => {
  const store = readStore();
  const { professional_id } = req.query;
  let shifts = [...store.shifts];
  if (professional_id && typeof professional_id === 'string') {
    shifts = shifts.filter((s: any) => s.professional_id === professional_id);
  }
  shifts.sort((a: any, b: any) => {
    const dateCmp = String(b.shift_date).localeCompare(String(a.shift_date));
    if (dateCmp !== 0) return dateCmp;
    return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
  });
  res.json(shifts);
});

app.post('/api/care-indicators/shifts', (req, res) => {
  const { shift, audit } = req.body || {};
  if (!shift || !shift.professional_id || !shift.unit_id || !shift.shift_date || !shift.shift_type) {
    return res.status(400).json({ error: 'Dados obrigatórios do plantão não informados.' });
  }
  const store = readStore();
  const now = new Date().toISOString();

  // Check uniqueness by (professional_id, unit_id, shift_date, shift_type)
  const duplicate = store.shifts.find(
    (s: any) =>
      s.id !== shift.id &&
      s.professional_id === shift.professional_id &&
      s.unit_id === shift.unit_id &&
      s.shift_date === shift.shift_date &&
      s.shift_type === shift.shift_type
  );

  if (duplicate) {
    return res.status(409).json({
      error: `Já existe um registro para este profissional, unidade, data (${shift.shift_date}) e turno (${shift.shift_type}).`,
      existingId: duplicate.id,
    });
  }

  const existingIdx = shift.id ? store.shifts.findIndex((s: any) => s.id === shift.id) : -1;
  if (existingIdx >= 0) {
    const current = store.shifts[existingIdx];
    // Prevent silent edit after submission unless action is validation/return/correction request
    const isWorkflowAction = ['APROVADO', 'DEVOLVIDO_PARA_CORRECAO', 'SOLICITACAO_CORRECAO'].includes(audit?.action);
    if (!isWorkflowAction && !['RASCUNHO', 'DEVOLVIDO_CORRECAO'].includes(current.status)) {
      return res.status(403).json({
        error: 'Registro já enviado/aprovado não pode ser alterado diretamente. Utilize o fluxo controlado de correção.',
      });
    }
    const updated = {
      ...current,
      ...shift,
      updated_at: now,
    };
    store.shifts[existingIdx] = updated;
    if (audit) {
      store.auditLogs.unshift({
        id: generateUuid(),
        shift_id: updated.id,
        action: audit.action,
        actor_id: audit.actor_id,
        actor_name: audit.actor_name,
        actor_role: audit.actor_role,
        previous_status: current.status,
        new_status: updated.status,
        details: audit.details,
        justification: audit.justification || null,
        snapshot_json: updated,
        created_at: now,
      });
    }
    writeStore(store);
    return res.json(updated);
  } else {
    const newRecord = {
      ...shift,
      id: generateUuid(),
      created_at: now,
      updated_at: now,
    };
    store.shifts.unshift(newRecord);
    if (audit) {
      store.auditLogs.unshift({
        id: generateUuid(),
        shift_id: newRecord.id,
        action: audit.action,
        actor_id: audit.actor_id,
        actor_name: audit.actor_name,
        actor_role: audit.actor_role,
        previous_status: null,
        new_status: newRecord.status,
        details: audit.details,
        justification: audit.justification || null,
        snapshot_json: newRecord,
        created_at: now,
      });
    }
    writeStore(store);
    return res.json(newRecord);
  }
});

app.delete('/api/care-indicators/shifts/:id', (req, res) => {
  const store = readStore();
  const { id } = req.params;
  const { actor_id, actor_name, actor_role, justification } = req.body || {};
  const idx = store.shifts.findIndex((s: any) => s.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Registro de plantão não encontrado.' });
  }
  const deletedShift = store.shifts[idx];
  store.shifts.splice(idx, 1);
  if (actor_id) {
    store.auditLogs.unshift({
      id: generateUuid(),
      shift_id: null,
      action: 'REGISTRO_EXCLUIDO',
      actor_id,
      actor_name: actor_name || 'Usuário',
      actor_role: actor_role || 'FISIOTERAPEUTA',
      previous_status: deletedShift.status,
      new_status: 'EXCLUIDO',
      details: `Registro do plantão de ${deletedShift.shift_date} (${deletedShift.shift_type} - ${deletedShift.unit_name}) do profissional ${deletedShift.professional_name} foi excluído por ${actor_name}.`,
      justification: justification || null,
      snapshot_json: deletedShift,
      created_at: new Date().toISOString(),
    });
  }
  writeStore(store);
  return res.json({ success: true, deletedId: id });
});

app.get('/api/care-indicators/audit', (req, res) => {
  const store = readStore();
  const { shift_id } = req.query;
  let logs = [...store.auditLogs];
  if (shift_id && typeof shift_id === 'string') {
    logs = logs.filter((l: any) => l.shift_id === shift_id);
  }
  logs.sort((a: any, b: any) => String(b.created_at).localeCompare(String(a.created_at)));
  res.json(logs);
});

export default app;

