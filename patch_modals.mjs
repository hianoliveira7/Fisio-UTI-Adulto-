import fs from 'fs';

const files = [
  'src/components/AlarmManagerModal.tsx',
  'src/components/AudioSettingsModal.tsx',
  'src/components/ClinicalCalculatorModal.tsx',
  'src/components/ClinicalCaseModal.tsx',
  'src/components/ClinicalCasesCard.tsx',
  'src/components/EducationalModal.tsx',
  'src/components/LungConfigCard.tsx',
  'src/components/PatientConfigModal.tsx',
];

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');

  // 1. Add useTheme import if missing
  if (!content.includes('useTheme')) {
    content = "import { useTheme } from '../context/ThemeContext';\n" + content;
  }

  // 2. Add const { isLight } = useTheme(); inside component body
  // Find the first line after export const Component = ... => {
  const componentMatch = content.match(/(export const \w+[^=]*=\s*\([^)]*\)\s*=>\s*\{)/);
  if (componentMatch && !content.includes('const { isLight } = useTheme()')) {
    content = content.replace(componentMatch[0], `${componentMatch[0]}\n  const { isLight } = useTheme();`);
  }

  // 3. Replace modal outer wrappers bg-[#0a0a0e] border-zinc-800
  content = content.replace(
    /className="bg-\[#0a0a0e\] border border-zinc-800([^"]*)"/g,
    'className={`border rounded-2xl shadow-2xl overflow-hidden ${isLight ? \'bg-white border-slate-200 text-slate-900\' : \'bg-[#0a0a0e] border-zinc-800 text-white\'}$1`}'
  );

  content = content.replace(
    /className="bg-\\[#0a0a0e\\] rounded-xl border border-zinc-800\/90([^"]*)"/g,
    'className={`rounded-xl border shadow-xl overflow-hidden ${isLight ? \'bg-white border-slate-200 text-slate-900\' : \'bg-[#0a0a0e] border-zinc-800/90 text-white\'}$1`}'
  );

  // Replace headers bg-[#0e0f14] border-zinc-800
  content = content.replace(
    /className="p-4 bg-\[#0e0f14\] border-b border-zinc-800([^"]*)"/g,
    'className={`p-4 border-b flex items-center justify-between ${isLight ? \'bg-slate-50 border-slate-200\' : \'bg-[#0e0f14] border-zinc-800\'}$1`}'
  );

  content = content.replace(
    /className="p-3.5 bg-\[#0e0f14\] border-b border-zinc-800([^"]*)"/g,
    'className={`p-3.5 border-b flex items-center justify-between ${isLight ? \'bg-slate-50 border-slate-200\' : \'bg-[#0e0f14] border-zinc-800\'}$1`}'
  );

  content = content.replace(
    /className="p-2.5 bg-\[#0e0f14\] border-b border-zinc-800([^"]*)"/g,
    'className={`p-2.5 border-b flex items-center justify-between ${isLight ? \'bg-slate-50 border-slate-200\' : \'bg-[#0e0f14] border-zinc-800\'}$1`}'
  );

  // Replace footers bg-[#0e0f14] border-zinc-800
  content = content.replace(
    /className="p-3 bg-\[#0e0f14\] border-t border-zinc-800([^"]*)"/g,
    'className={`p-3 border-t flex items-center justify-between ${isLight ? \'bg-slate-50 border-slate-200\' : \'bg-[#0e0f14] border-zinc-800\'}$1`}'
  );

  // Replace inner card boxes bg-[#0e0f14] or bg-[#070709]
  content = content.replace(
    /className="bg-\[#0e0f14\] p-3([^"]*)"/g,
    'className={`p-3 rounded-xl border ${isLight ? \'bg-slate-50 border-slate-200 text-slate-900\' : \'bg-[#0e0f14] border-zinc-800/80 text-white\'}$1`}'
  );

  content = content.replace(
    /className="bg-\[#0e0f14\] p-3\.5([^"]*)"/g,
    'className={`p-3.5 rounded-xl border ${isLight ? \'bg-slate-50 border-slate-200 text-slate-900\' : \'bg-[#0e0f14] border-zinc-800/80 text-white\'}$1`}'
  );

  content = content.replace(
    /className="bg-\[#070709\]([^"]*)"/g,
    'className={`p-3 rounded-xl border ${isLight ? \'bg-slate-100 border-slate-200 text-slate-800\' : \'bg-[#070709] border-zinc-800 text-zinc-200\'}$1`}'
  );

  // Text colors text-zinc-100, text-zinc-300, text-zinc-400
  content = content.replace(/text-zinc-100/g, "${isLight ? 'text-slate-900' : 'text-zinc-100'}");
  content = content.replace(/text-zinc-300/g, "${isLight ? 'text-slate-700' : 'text-zinc-300'}");
  content = content.replace(/text-zinc-400/g, "${isLight ? 'text-slate-500' : 'text-zinc-400'}");

  fs.writeFileSync(file, content, 'utf8');
  console.log(`Patched ${file}`);
}
