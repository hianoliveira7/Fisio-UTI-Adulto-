
import * as pdfjsLib from 'pdfjs-dist';
import { DutyShift } from '../types';

// Configure PDF.js worker using UNPKG to ensure stability across both Vite development and Vercel production hosting
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@5.5.207/build/pdf.worker.min.mjs';

export async function parseSchedulePDF(file: File, month: number, year: number, validStaffNames?: string[]): Promise<DutyShift[]> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  
  const images: string[] = [];
  
  console.log(`Iniciando processamento de PDF com ${pdf.numPages} páginas...`);

  // Processar páginas em paralelo para maior velocidade
  const pagePromises = Array.from({ length: pdf.numPages }, (_, i) => i + 1).map(async (pageNum) => {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2.5 }); // Alta definição das tabelas de escalas e texto minúsculo
    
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
    
    // Converte para JPEG com qualidade 0.95 para texto ultra nítido na leitura da tabela
    return canvas.toDataURL('image/jpeg', 0.95).split(',')[1];
  });

  const results = await Promise.all(pagePromises);
  results.forEach(img => {
    if (img) images.push(img);
  });

  return await interpretScheduleWithBackend(images, month, year, validStaffNames);
}

async function interpretScheduleWithBackend(images: string[], month: number, year: number, validStaffNames?: string[]): Promise<DutyShift[]> {
  console.log(`Enviando ${images.length} páginas de escala para processamento seguro via API...`);
  
  const response = await fetch('/api/parse-schedule', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      images,
      month,
      year,
      validStaffNames
    })
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Erro do servidor ao analisar PDF (${response.status})`);
  }

  const shifts: DutyShift[] = await response.json();
  return shifts;
}

