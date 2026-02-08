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
          .no-print { display: none !important; }
          .evolution-print-container { background: white !important; color: black !important; }
        }
        .evolution-print-container {
          font-family: Arial, sans-serif;
          font-size: 8px;
          color: #1a1a1a;
          line-height: 1.2;
          width: 287mm;
          margin: 0 auto;
        }
        .print-header-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr 1fr 1fr;
          border: 1px solid #444;
          background: #f8f8f8;
          margin-bottom: 5px;
          text-align: center;
        }
        .header-cell { border-right: 1px solid #ddd; padding: 2px; }
        .header-label { font-weight: 800; background: #eee; border-bottom: 1px solid #ddd; padding: 1px; font-size: 7px; text-transform: uppercase; }
        .patient-block {
          border: 1.5px solid #2d5a27;
          margin-bottom: 10px;
          page-break-inside: avoid;
        }
        .block-header {
          display: grid;
          grid-template-columns: 100px 1fr 200px 100px 60px;
          background: #d9ead3;
          border-bottom: 1px solid #2d5a27;
          font-weight: bold;
          font-size: 9px;
        }
        .block-header > div { padding: 4px; border-right: 1px solid #2d5a27; }
        .info-row {
          display: grid;
          grid-template-columns: 120px 1fr;
          border-bottom: 1px solid #eee;
        }
        .info-label { font-weight: bold; background: #f3f3f3; padding: 2px 4px; border-right: 1px solid #eee; }
        .info-content { padding: 2px 4px; }
        
        .eval-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          background: #fff;
        }
        .eval-cell { border: 1px solid #eee; padding: 3px; }
        .eval-label { font-weight: bold; color: #555; font-size: 7px; margin-bottom: 2px; text-transform: uppercase; }
        
        .section-divider {
          background: #2d5a27;
          color: white;
          text-align: center;
          font-weight: bold;
          text-transform: uppercase;
          font-size: 7px;
          padding: 1px;
        }
        .notes-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          background: #fff2cc;
        }
        .note-cell { border: 1px solid #d9ad26; padding: 4px; min-height: 30px; }
      `}</style>

      {/* Cabeçalho da Unidade */}
      <div className="print-header-grid">
        <div className="header-cell">
          <div className="header-label">TURNO</div>
          <div className="font-bold">Matutino / Vespertino / Noturno</div>
        </div>
        <div className="header-cell">
          <div className="header-label">FISIOTERAPEUTA</div>
          <div>{therapists.join(' / ') || '—'}</div>
        </div>
        <div className="header-cell">
          <div className="header-label">MÉDICO</div>
          <div>{doctors.join(' / ') || '—'}</div>
        </div>
        <div className="header-cell">
          <div className="header-label">ENFERMEIRA(O)</div>
          <div>{nurses.join(' / ') || '—'}</div>
        </div>
        <div className="header-cell" style={{ borderRight: 0 }}>
          <div className="header-label">N° Pacientes</div>
          <div className="font-bold">{data.length}</div>
        </div>
      </div>

      {/* Blocos de Pacientes */}
      {data.map((item, idx) => (
        <div key={idx} className="patient-block">
          <div className="block-header">
            <div>LEITO {item.admission.leito}</div>
            <div style={{ textTransform: 'uppercase' }}>{item.admission.patient_name}</div>
            <div style={{ fontWeight: 'normal' }}>PRÉVIA: {item.admission.condicao_previa || 'CAPACIDADE PRESERVADA'}</div>
            <div style={{ fontWeight: 'normal' }}>RELATO DE CAPACIDADE PRESERVADA</div>
            <div style={{ borderRight: 0 }}>IMS hj: {item.evolution?.ims_score || 0}</div>
          </div>

          <div className="info-row">
            <div className="info-label">DIAGNÓSTICOS:</div>
            <div className="info-content font-bold">{item.admission.diagnostico}</div>
          </div>
          <div className="info-row">
            <div className="info-label">COMORBIDADES:</div>
            <div className="info-content">{item.admission.comorbidades || 'N/A'}</div>
          </div>
          <div className="info-row">
            <div className="info-label">META FISIOTER.:</div>
            <div className="info-content font-bold" style={{ color: '#2d5a27' }}>
              {item.evolution?.metas_motoras?.join(', ')} | {item.evolution?.metas_resp?.join(', ')}
            </div>
          </div>

          <div className="section-divider">Avaliação Cinético-Funcional</div>
          
          <div className="eval-grid">
            <div className="eval-cell">
              <div className="eval-label">Histórico Motor</div>
              <div>{item.evolution?.is_sedated ? 'SEDADO / BLOQUEADO' : 'NÍVEL: ' + (item.evolution?.nivel_independencia || 'N/A')}</div>
            </div>
            <div className="eval-cell">
              <div className="eval-label">Histórico Resp.</div>
              <div>{item.evolution?.is_vm ? `VM (${item.evolution.modo_vm})` : item.evolution?.outro_disp || 'AR AMBIENTE'}</div>
            </div>
            <div className="eval-cell">
              <div className="eval-label">Aval. Neurológica</div>
              <div>{item.evolution?.is_sedated ? `RASS: ${item.evolution.rass}` : `GLASGOW: ${item.evolution?.glasgow || 'N/A'}`}</div>
            </div>
            <div className="eval-cell">
              <div className="eval-label">Cardiorresp.</div>
              <div>RITMO: {item.evolution?.ritmo_cardiaco || 'SINUSAL'} | {item.evolution?.hemodinamica || 'ESTÁVEL'}</div>
            </div>
            <div className="eval-cell" style={{ gridColumn: 'span 2' }}>
              <div className="eval-label">Suporte Ventilatório</div>
              <div className="font-bold">
                {item.evolution?.is_vm ? 
                  `${item.evolution.modo_vm} | Params: ${item.evolution.parametros_vm || 'Padrão'}` : 
                  `ESPONTÂNEA: ${item.evolution?.outro_disp || 'AA'}`}
                {' | '} SpO2: {item.evolution?.spo2 || '—'}
              </div>
            </div>
            <div className="eval-cell">
              <div className="eval-label">Capacidade Funcional</div>
              <div>IMS: {item.evolution?.ims_score || 0} / 10</div>
            </div>
            <div className="eval-cell">
              <div className="eval-label">Exame de Imagem</div>
              <div>{item.evolution?.raio_x || 'Sem alterações agudas'}</div>
            </div>
          </div>

          <div className="section-divider">Conduta Fisioterapêutica e Evolução</div>
          <div className="eval-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="eval-cell">
              <div className="eval-label">Conduta Motora</div>
              <div className="font-bold uppercase">{item.evolution?.condutas_motoras?.join(', ') || 'POSICIONAMENTO'}</div>
            </div>
            <div className="eval-cell">
              <div className="eval-label">Conduta Respiratória</div>
              <div className="font-bold uppercase">{item.evolution?.condutas_resp?.join(', ') || 'MONITORIZAÇÃO'}</div>
            </div>
          </div>

          <div className="notes-grid">
            <div className="note-cell">
              <div className="eval-label" style={{ color: '#d9ad26' }}>Anotações Manhã</div>
              <div style={{ fontStyle: 'italic' }}>{item.evolution?.obs_manha || 'Sem intercorrências.'}</div>
            </div>
            <div className="note-cell">
              <div className="eval-label" style={{ color: '#d9ad26' }}>Anotações Tarde</div>
              <div style={{ fontStyle: 'italic' }}>Manuseio sem intercorrências. Mantém plano clínico.</div>
            </div>
            <div className="note-cell">
              <div className="eval-label" style={{ color: '#d9ad26' }}>Anotações Noite</div>
              <div style={{ fontStyle: 'italic' }}>{item.evolution?.obs_noite || 'Quadro estável. Segue em monitorização.'}</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default EvolutionPrintSheet;