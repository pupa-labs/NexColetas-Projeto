import React, { useState } from 'react';
import { BookOpen, FileText } from 'lucide-react';

interface DocItem {
  id: string;
  filename: string;
  title: string;
  content: string;
}

interface DocumentationViewProps {
  docs: DocItem[];
}

export const DocumentationView: React.FC<DocumentationViewProps> = ({ docs }) => {
  const [selectedDocId, setSelectedDocId] = useState<string>(docs[0]?.id || 'architecture');

  if (!docs || docs.length === 0) {
    return (
      <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center">
        <p className="text-sm text-neutral-600">Carregando documentação técnica oficial em /docs...</p>
      </div>
    );
  }

  const activeDoc = docs.find((d) => d.id === selectedDocId) || docs[0];

  return (
    <div className="bg-white border border-neutral-200 rounded-xl p-6">
      <div className="pb-6 border-b border-neutral-200">
        <div className="text-xs text-[#166534] font-medium">
          Etapa 6 · Documentação Oficial de Engenharia e Arquitetura
        </div>
        <h2 className="text-xl font-bold text-[#111827] mt-1">
          Repositório de Especificações Técnicas (/docs)
        </h2>
        <p className="text-sm text-neutral-600 mt-1">
          Documentação versionada de Arquitetura, Banco de Dados Supabase, Segurança RLS/LGPD, API REST, Deploy Hostinger e Qualidade.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
        <div className="lg:col-span-4 space-y-2">
          {docs.map((doc) => {
            const isSelected = doc.id === activeDoc.id;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedDocId(doc.id)}
                className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#F1FDF4] border-[#166534] text-[#0B2E1E]'
                    : 'bg-white border-neutral-200 hover:bg-neutral-50 text-[#111827]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#166534] shrink-0" />
                  <span className="font-mono text-xs font-semibold">docs/{doc.filename}</span>
                </div>
                <div className="text-xs font-medium mt-1">{doc.title}</div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 bg-[#F4F5F4] border border-neutral-200 rounded-xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#0B2E1E]" />
              <h3 className="text-base font-bold text-[#111827]">{activeDoc.title}</h3>
            </div>
            <span className="font-mono text-xs text-neutral-500">docs/{activeDoc.filename}</span>
          </div>
          <pre className="mt-4 text-xs font-mono text-[#111827] whitespace-pre-wrap leading-relaxed overflow-x-auto max-h-[540px] overflow-y-auto">
            {activeDoc.content}
          </pre>
        </div>
      </div>
    </div>
  );
};
