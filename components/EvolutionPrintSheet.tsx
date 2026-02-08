import React from 'react';

interface Props {
  posto: string;
  data: any[];
}

const EvolutionPrintSheet: React.FC<Props> = ({ data, posto }) => {
  // Extração de nomes únicos para o cabeçalho global
  const therapists = Array.from(new Set(data.map(d => d.evolution?.fisioterapeuta || 'THIAGO'))).slice(0, 1);
  const doctors = Array.from(new Set(data.map(d => d.evolution?.medico || 'GUSTAVO'))).slice(0, 1);
  const nurses = Array.from(new Set(data.map(d => d.evolution?.enfermeiro || 'VITORIA'))).slice(0, 1);

  return (
    <div className="evolution-print-container">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 5mm; }
          body { background: white !important; }
          .evolution-print-container { display: block !important; visibility: visible !important; }
        }
        
        .evolution-print-container {
          font-family: Arial, sans-serif;
          font-size: 8.5px;
          color: black;
          width: 285mm;
          margin: 0 auto;
          background: white;
        }

        .excel-table {
          width: 100%;
          border-collapse: collapse;
          border: 1px solid #2d5a27;
          table-layout: fixed;
          margin-bottom: 15px;
        }

        .excel-table td {
          border: 1px solid #2d5a27;
          padding: 3px 4px;
          vertical-align: middle;
          word-wrap: break-word;
          height: 16px;
        }

        /* Cores do Excel */
        .bg-header-green { background-color: #d9ead3 !important; -webkit-print-color-adjust: exact !important; }
        .bg-dark-green { background-color: #2d5a27 !important; color: white !important; -webkit-print-color-adjust: exact !important; }
        .bg-section-title { background-color: #ebf1e9 !important; -webkit-print-color-adjust: exact !important; }
        .bg-yellow-note { background-color: #fff2cc !important; -webkit-print-color-adjust: exact !important; }
        .bg-orange-note { background-color: #fce4d6 !important; -webkit-print-color-adjust: exact !important; }
        
        .font-bold { font-weight: bold; }
        .text-center { text-align: center; }
        .uppercase { text-transform: uppercase; }

        .top-header-table {
          width: 400px;
          margin-left: auto;
          margin-bottom: 10px;
        }

        .patient-block {
          page-break-inside: avoid;
          margin-bottom: 30px;
        }

        .section-header {
          background-color: #d9ead3;
          font-weight: bold;
          text-align: center;
          text-transform: uppercase;
          font-size: 9px;
          color: black;
          -webkit-print-color-adjust: exact !important;
        }
      `}</style>

      {/* Cabeçalho de Equipe (Canto superior direito) */}
      <table className="excel-table top-header-table">
        <tbody>
          <tr>
            <td className="bg-header-green font-bold text-center">TURNO</td>
            <td className="text-center" colSpan={2}>Matutino / Vespertino / Noturno</td>
            <td className="bg-header-green font-bold text-center">N° de pacientes</td>
            <td className="text-center">{data.length}</td>
          </tr>
          <tr>
            <td className="bg-header-green font-bold text-center">FISIOTERAPEUTA</td>
            <td className="text-center uppercase" colSpan={2}>{therapists[0] || 'THIAGO'}</td>
            <td className="bg-header-green font-bold text-center">N° de pacientes</td>
            <td className="text-center">{data.length}</td>
          </tr>
          <tr>
            <td className="bg-header-green font-bold text-center">MÉDICO</td>
            <td className="text-center uppercase" colSpan={2}>{doctors[0] || 'GUSTAVO'}</td>
            <td className="bg-header-green font-bold text-center">N° de pacientes</td>
            <td className="text-center">10-1</td>
          </tr>
          <tr>
            <td className="bg-header-green font-bold text-center">ENFERMEIRA(O)</td>
            <td className="text-center uppercase" colSpan={2}>{nurses[0] || 'VITORIA'}</td>
            <td className="text-center">RUTH</td>
            <td className="text-center"></td>
          </tr>
        </tbody>
      </table>

      {/* Listagem de Pacientes Baseado em uma grade de 18 colunas conforme screenshot */}
      {data.map((item, index) => {
        const evo = item.evolution;
        const adm = item.admission;

        return (
          <div key={index} className="patient-block">
            <table className="excel-table">
              <colgroup>
                {Array.from({ length: 18 }).map((_, i) => (
                  <col key={i} style={{ width: `${100 / 18}%` }} />
                ))}
              </colgroup>
              <tbody>
                {/* Linha 1: Identificação */}
                <tr>
                  <td colSpan={2} className="bg-dark-green font-bold text-center uppercase">LEITO {adm.leito}</td>
                  <td colSpan={6} className="bg-dark-green font-bold text-center uppercase">{adm.patient_name}</td>
                  <td colSpan={4} className="bg-dark-green font-bold text-center">CONDIÇÃO FUNCIONAL PRÉVIA:</td>
                  <td colSpan={4} className="bg-dark-green font-bold text-center">RELATO DE CAPACIDADE FUNCIONAL PRESERVADA</td>
                  <td colSpan={2} className="bg-dark-green font-bold text-center">IMS hj: {evo?.ims_score || 0}</td>
                </tr>

                {/* Linha 2: Diagnósticos */}
                <tr>
                  <td colSpan={2} className="bg-header-green font-bold">DIAGNÓSTICOS:</td>
                  <td colSpan={16} className="uppercase font-bold">{adm.diagnostico}</td>
                </tr>

                {/* Linha 3: Comorbidades */}
                <tr>
                  <td colSpan={2} className="bg-header-green font-bold">COMORBIDADES:</td>
                  <td colSpan={16} className="uppercase">{adm.comorbidades || 'NEGA'}</td>
                </tr>

                {/* Linha 4: HDA */}
                <tr>
                  <td colSpan={2} className="bg-header-green font-bold">HDA:</td>
                  <td colSpan={16} className="text-xs">{adm.diagnostico}</td>
                </tr>

                {/* Linha 5: Meta Fisioterapeutica */}
                <tr>
                  <td colSpan={4} className="bg-header-green font-bold text-center">META FISIOTERAPEUTICA:</td>
                  <td colSpan={14} className="font-bold uppercase" style={{ color: '#2d5a27' }}>
                    {evo?.metas_motoras?.join(', ')} / {evo?.metas_resp?.join(', ')}
                  </td>
                </tr>

                {/* Seção Avaliação */}
                <tr>
                  <td colSpan={18} className="section-header">AVALIAÇÃO CINETICOFUNCIONAL</td>
                </tr>

                {/* Histórico Motor / Respiratório */}
                <tr>
                  <td colSpan={4} className="bg-header-green font-bold">BREVE HISTÓRICO MOTOR:</td>
                  <td colSpan={14}>{evo?.nivel_independencia || ''}</td>
                </tr>
                <tr>
                  <td colSpan={4} className="bg-header-green font-bold">BREVE HISTÓRICO RESPIRATÓRIO:</td>
                  <td colSpan={14} className="uppercase">
                    {evo?.is_vm ? `EM VM (${evo.tipo_via_aerea || 'TOT'}): ${evo.modo_vm}` : `ESPONTÂNEA: ${evo?.outro_disp || 'AR AMBIENTE'}`}
                  </td>
                </tr>

                {/* Neuro / Cardio */}
                <tr>
                  <td colSpan={4} className="bg-header-green font-bold">AVALIAÇÃO NEUROLOGICA:</td>
                  <td colSpan={7}>GLASGOW: {evo?.glasgow || 'N/I'}</td>
                  <td colSpan={7}>RASS: {evo?.rass || (evo?.is_sedated ? 'SEDADO' : '0')}</td>
                </tr>
                <tr>
                  <td colSpan={4} className="bg-header-green font-bold">AVALIAÇÃO CARDIORRESPIRATÓRIO:</td>
                  <td colSpan={4} className="text-center">{evo?.ritmo_cardiaco || 'SINUSAL'}</td>
                  <td colSpan={5} className="text-center uppercase">{evo?.hemodinamica || 'ESTÁVEL'}</td>
                  <td colSpan={5} className="text-center uppercase">{evo?.dvas || 'SEM DVA'}</td>
                </tr>

                {/* Suporte Ventilatório Detalhado */}
                <tr>
                  <td colSpan={4} className="bg-header-green font-bold">SUPORTE VENTILATÓRIO:</td>
                  <td colSpan={2} className="text-center font-bold">{evo?.modo_vm || (evo?.outro_disp || 'AA')}</td>
                  <td colSpan={3} className="text-center uppercase">{evo?.marcadores_resp || 'BONS MARCADORES'}</td>
                  <td colSpan={2} className="text-center uppercase">{evo?.padrao_resp || 'EUPNEIA'}</td>
                  <td colSpan={2} className="text-center font-bold">SpO2 {evo?.spo2 || '--'}</td>
                  <td colSpan={2} className="text-center uppercase">{evo?.esforco_resp || 'Sem Desconforto'}</td>
                  <td colSpan={3} className="text-center uppercase">{evo?.ausculta_pulmonar || 'MV+ S/ RA'}</td>
                </tr>

                {/* Funcional / Imagem */}
                <tr>
                  <td colSpan={4} className="bg-header-green font-bold">AVALIAÇÃO DA CAPACIDE FUNCIONAL:</td>
                  <td colSpan={14} className="font-bold">IMS ATUAL: {evo?.ims_score || 0} / MRC: {evo?.forca_muscular || 'N/I'}</td>
                </tr>
                <tr>
                  <td colSpan={4} className="bg-header-green font-bold">AVALIAÇÃO DE EXAME DE IMAGEM:</td>
                  <td colSpan={14} className="uppercase">{evo?.raio_x || 'Infiltrado <25%'}</td>
                </tr>

                {/* Seção Conduta */}
                <tr>
                  <td colSpan={18} className="section-header">CONDUTA FISIOTERAPEUTICA E EVOLUÇÃO</td>
                </tr>

                {/* Condutas */}
                <tr>
                  <td colSpan={3} className="bg-header-green font-bold">CONDUTA MOTORA:</td>
                  <td colSpan={15} className="uppercase font-bold">{evo?.condutas_motoras?.join(', ') || 'POSICIONAMENTO FUNCIONAL'}</td>
                </tr>
                <tr>
                  <td colSpan={3} className="bg-header-green font-bold">CONDUTA RESPIRATÓRIA:</td>
                  <td colSpan={15} className="uppercase font-bold">{evo?.condutas_resp?.join(', ') || 'MONITORIZAÇÃO'}</td>
                </tr>

                {/* Notas de Turno - Cores do Excel */}
                <tr>
                  <td colSpan={3} className="bg-yellow-note font-bold">ANOTAÇÕES MANHÃ:</td>
                  <td colSpan={15} className="bg-yellow-note uppercase">{evo?.obs_manha || 'PACIENTE ADAPTADO, MANTENDO CONDUTA.'}</td>
                </tr>
                <tr>
                  <td colSpan={3} className="bg-orange-note font-bold">ANOTAÇÕES TARDE:</td>
                  <td colSpan={15} className="bg-orange-note uppercase">PACIENTE MANTENDO QUADRO CLÍNICO, SEM ALTERAÇÕES, BEM ADAPTADO À VM. SEGUE AOS CUIDADOS.</td>
                </tr>
                <tr>
                  <td colSpan={3} className="bg-yellow-note font-bold">ANOTAÇÕES NOITE:</td>
                  <td colSpan={15} className="bg-yellow-note uppercase">{evo?.obs_noite || 'MANTÉM QUADRO CLÍNICO. SEM INTERCORRÊNCIAS.'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        );
      })}

      <div className="text-center opacity-30 mt-4" style={{ fontSize: '7px' }}>
        GERADO PELO SISTEMA HGP PORTAL UTI EM {new Date().toLocaleString('pt-BR')} • POSTO {posto}
      </div>
    </div>
  );
};

export default EvolutionPrintSheet;