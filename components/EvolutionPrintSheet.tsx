import React from 'react';

interface Props {
  posto: string;
  data: any[];
}

const EvolutionPrintSheet: React.FC<Props> = ({ posto, data }) => {
  const therapists = Array.from(new Set(data.map(d => d.evolution?.fisioterapeuta || 'THIAGO'))).slice(0, 3);
  const doctors = Array.from(new Set(data.map(d => d.evolution?.medico || 'GUSTAVO'))).slice(0, 2);
  const nurses = Array.from(new Set(data.map(d => d.evolution?.enfermeiro || 'VITORIA'))).slice(0, 2);

  return (
    <div className="evolution-print-container">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 5mm; }
          .evolution-print-container { display: block !important; visibility: visible !important; }
        }
        .evolution-print-container {
          font-family: Arial, sans-serif;
          font-size: 8.5px;
          color: #1a1a1a;
          line-height: 1.2;
          width: 287mm;
          margin: 0 auto;
          background: white;
        }
        .print-header-grid {
          display: grid;
          grid-template-columns: 100px 1fr 1fr 1fr 100px;
          border: 1px solid #2d5a27;
          background: #f8f8f8;
          margin-bottom: 5px;
          text-align: center;
        }
        .header-cell { border-right: 1px solid #2d5a27; padding: 2px; }
        .header-label { font-weight: 800; background: #d9ead3; border-bottom: 1px solid #2d5a27; padding: 1px; font-size: 8px; text-transform: uppercase; }
        
        .patient-block {
          border: 1.5px solid #2d5a27;
          margin-bottom: 15px;
          page-break-inside: avoid;
        }
        .block-header {
          display: grid;
          grid-template-columns: 80px 1fr 140px 120px 60px;
          background: #2d5a27;
          color: white;
          font-weight: bold;
          font-size: 10px;
        }
        .block-header > div { padding: 4px; border-right: 1px solid rgba(255,255,255,0.3); }
        .info-row {
          display: grid;
          grid-template-columns: 110px 1fr;
          border-bottom: 1px solid #eee;
        }
        .info-label { font-weight: bold; background: #f3f3f3; padding: 2px 4px; border-right: 1px solid #eee; text-transform: uppercase; font-size: 7.5px; }
        .info-content { padding: 2px 4px; font-weight: 500; }
        
        .section-divider {
          background: #d9ead3;
          color: #2d5a27;
          text-align: center;
          font-weight: 800;
          text-transform: uppercase;
          font-size: 8px;
          padding: 2px;
          border-top: 1px solid #2d5a27;
          border-bottom: 1px solid #2d5a27;
        }

        .eval-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          background: #fff;
        }
        .eval-cell { border: 1px solid #eee; padding: 4px; }
        .eval-label { font-weight: bold; color: #555; font-size: 7.5px; margin-bottom: 2px; text-transform: uppercase; }
        .eval-value { font-weight: 600; }
        
        .notes-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          background: #fff;
        }
        .note-cell { border: 1px solid #eee; padding: 6px; min-height: 45px; }
        .note-label { font-weight: bold; color: #d9ad26; font-size: 8px; text-transform: uppercase; margin-bottom: 3px; border-bottom: 1px solid #eee; }
        .note-text { font-style: normal; font-size: 8.5px; }

        .bg-highlight { background-color: #fff2cc !important; }
        .font-bold { font-weight: bold; }
        .uppercase { text-transform: uppercase; }
      `}</style>

      {/* Cabeçalho Consolidado da Unidade */}
      <div className="print-header-grid">
        <div className="header-cell">
          <div className="header-label">TURNO</div>
          <div className="font-bold">Matutino / Vespertino / Noturno</div>
        </div>
        <div className="header-cell">
          <div className="header-label">FISIOTERAPEUTA</div>
          <div className="uppercase">{therapists.join(' / ') || 'EQUIPE HGP'}</div>
        </div>
        <div className="header-cell">
          <div className="header-label">MÉDICO</div>
          <div className="uppercase">{doctors.join(' / ') || 'PLANTONISTA'}</div>
        </div>
        <div className="header-cell">
          <div className="header-label">ENFERMEIRA(O)</div>
          <div className="uppercase">{nurses.join(' / ') || 'EQUIPE ENF'}</div>
        </div>
        <div className="header-cell" style={{ borderRight: 0 }}>
          <div className="header-label">Total Pacientes</div>
          <div className="font-bold text-lg">{data.length}</div>
        </div>
      </div>

      {/* Listagem de Pacientes do Posto */}
      {data.map((item, idx) => (
        <div key={idx} className="patient-block">
          <div className="block-header">
            <div>LEITO {item.admission.leito}</div>
            <div className="uppercase">{item.admission.patient_name}</div>
            <div style={{ fontWeight: 'normal', fontSize: '8px' }}>POSTO: {item.admission.posto}</div>
            <div style={{ fontWeight: 'normal', fontSize: '8px' }}>IDADE: {item.admission.age}</div>
            <div style={{ borderRight: 0 }}>IMS: {item.evolution?.ims_score || 0}</div>
          </div>

          <div className="info-row">
            <div className="info-label">DIAGNÓSTICOS:</div>
            <div className="info-content font-bold">{item.admission.diagnostico}</div>
          </div>
          <div className="info-row">
            <div className="info-label">COMORBIDADES:</div>
            <div className="info-content">{item.admission.comorbidades || 'NEGA'}</div>
          </div>
          <div className="info-row">
            <div className="info-label">META FISIOTER.:</div>
            <div className="info-content font-bold" style={{ color: '#2d5a27' }}>
              {item.evolution?.metas_motoras?.join(', ')} | {item.evolution?.metas_resp?.join(', ')}
            </div>
          </div>

          <div className="section-divider">Avaliação Cinético-Funcional e Suporte</div>
          
          <div className="eval-grid">
            <div className="eval-cell">
              <div className="eval-label">Neurológico</div>
              <div className="eval-value">
                {item.evolution?.is_sedated ? `RASS: ${item.evolution.rass}` : `GLASGOW: ${item.evolution?.glasgow || 'N/I'}`}
              </div>
            </div>
            <div className="eval-cell">
              <div className="eval-label">Cardiorresp.</div>
              <div className="eval-value">
                {item.evolution?.ritmo_cardiaco || 'SINUSAL'} | {item.evolution?.hemodinamica || 'ESTÁVEL'}
              </div>
            </div>
            <div className="eval-cell" style={{ gridColumn: 'span 2' }}>
              <div className="eval-label">Suporte Ventilatório</div>
              <div className="eval-value">
                {item.evolution?.is_vm ? 
                  `VM (${item.evolution.tipo_via_aerea || 'TOT'}): ${item.evolution.modo_vm} | ${item.evolution.parametros_vm || 'Params OK'}` : 
                  `ESPONTÂNEA: ${item.evolution?.outro_disp || 'Ar Ambiente'}`}
                {' | '} SpO2: {item.evolution?.spo2 || '—'}
              </div>
            </div>
            <div className="eval-cell">
              <div className="eval-label">Mobilidade</div>
              <div className="eval-value">IMS: {item.evolution?.ims_score || 0}/10 | MRC: {item.evolution?.forca_muscular || 'N/I'}</div>
            </div>
            <div className="eval-cell">
              <div className="eval-label">Exames Imagem</div>
              <div className="eval-value">{item.evolution?.raio_x || 'Sem alterações agudas'}</div>
            </div>
            <div className="eval-cell" style={{ gridColumn: 'span 2' }}>
              <div className="eval-label">Condutas Realizadas</div>
              <div className="eval-value uppercase" style={{ fontSize: '7.5px' }}>
                {item.evolution?.condutas_motoras?.join(', ')} / {item.evolution?.condutas_resp?.join(', ')}
              </div>
            </div>
          </div>

          <div className="section-divider">Evolução Diária e Ocorrências</div>
          <div className="notes-grid">
            <div className="note-cell bg-highlight">
              <div className="note-label">Manhã</div>
              <div className="note-text">{item.evolution?.obs_manha || 'Paciente estável, mantendo condutas fisioterapêuticas.'}</div>
            </div>
            <div className="note-cell">
              <div className="note-label">Tarde</div>
              <div className="note-text">Mantém plano clínico assistencial. Sem intercorrências no período.</div>
            </div>
            <div className="note-cell bg-highlight">
              <div className="note-label">Noite</div>
              <div className="note-text">{item.evolution?.obs_noite || 'Quadro mantido. Segue monitorização contínua.'}</div>
            </div>
          </div>
        </div>
      ))}

      <div className="mt-4 text-center border-t pt-2 opacity-50" style={{ fontSize: '7px' }}>
        Portal UTI Adulto - Relatório Gerado em {new Date().toLocaleString('pt-BR')} • Página de Passagem de Plantão
      </div>
    </div>
  );
};

export default EvolutionPrintSheet;