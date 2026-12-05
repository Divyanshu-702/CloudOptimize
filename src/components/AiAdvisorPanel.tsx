import React, { useState } from 'react';
import {
  Sparkles,
  Send,
  Terminal,
  Copy,
  Check,
  AlertTriangle,
  Loader2,
  Cpu,
  Bot,
  User,
  Zap,
} from 'lucide-react';
import { VmInstance, AiAdvisorResponse } from '../types/vm';

interface AiAdvisorPanelProps {
  vms: VmInstance[];
  selectedVmContext?: VmInstance | null;
}

export const AiAdvisorPanel: React.FC<AiAdvisorPanelProps> = ({ vms, selectedVmContext }) => {
  const [loadingAdvisor, setLoadingAdvisor] = useState(false);
  const [advisorData, setAdvisorData] = useState<AiAdvisorResponse | null>(null);

  // Chat state
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([
    {
      role: 'assistant',
      content:
        'Hello! I am SkyScale Copilot, powered by Gemini 3.8 Flash. I can analyze your multi-cloud VM topology, generate Terraform rightsizing manifests, review risk factors, or design zero-downtime migration strategies.',
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loadingChat, setLoadingChat] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Trigger server AI advisor analysis
  const handleGeneratePlan = async () => {
    setLoadingAdvisor(true);
    try {
      const response = await fetch('/api/gemini/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vms: vms.map((v) => ({
            name: v.name,
            provider: v.provider,
            instanceType: v.instanceType,
            vCpu: v.vCpu,
            ramGb: v.ramGb,
            workloadType: v.workloadType,
            status: v.status,
            avgCpu30d: v.avgCpu30d,
            avgMem30d: v.avgMem30d,
            monthlyCost: v.monthlyCost,
            environment: v.tags.environment,
          })),
          targetGoal: 'Maximum Cost Efficiency & Zero Performance Outages',
        }),
      });

      if (!response.ok) throw new Error('Server API call failed');
      const data: AiAdvisorResponse = await response.json();
      setAdvisorData(data);
    } catch (err: any) {
      console.error('Failed to fetch AI analysis:', err);
    } finally {
      setLoadingAdvisor(false);
    }
  };

  // Send message to server Gemini Chat
  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = customPrompt || inputMessage;
    if (!textToSend.trim() || loadingChat) return;

    const newMessages = [...chatMessages, { role: 'user' as const, content: textToSend }];
    setChatMessages(newMessages);
    if (!customPrompt) setInputMessage('');
    setLoadingChat(true);

    try {
      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages,
          selectedVmContext: selectedVmContext || null,
        }),
      });

      if (!response.ok) throw new Error('Chat API call failed');
      const data = await response.json();

      setChatMessages((prev) => [...prev, { role: 'assistant', content: data.text }]);
    } catch (err: any) {
      console.error('Chat error:', err);
      setChatMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Sorry, I encountered an issue connecting to the AI server.' },
      ]);
    } finally {
      setLoadingChat(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Automated AI Infrastructure Plan Generator */}
      <div className="lg:col-span-7 space-y-6">
        <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-wider mb-1">
                <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" /> AI Infrastructure Architect
              </div>
              <h2 className="text-xl font-bold text-white font-mono">Automated Multi-Cloud Fleet Audit</h2>
            </div>

            <button
              onClick={handleGeneratePlan}
              disabled={loadingAdvisor}
              className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl text-xs font-semibold transition-all shadow-md flex items-center gap-2 shrink-0 disabled:opacity-50"
            >
              {loadingAdvisor ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing VM Fleet...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Run Gemini Rightsizing Audit</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-slate-400">
            Triggers a deep-reasoning synthesis of your {vms.length} cloud instances using Gemini 3.8 Flash to generate optimal target machine types, risk assessments, and Terraform code.
          </p>

          {/* AI Advisor Output Box */}
          {advisorData && (
            <div className="mt-6 space-y-4 border-t border-slate-800 pt-4">
              {/* Executive Summary */}
              <div className="p-4 bg-indigo-950/40 border border-indigo-800/80 rounded-xl">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-300 mb-1">Executive Summary</h3>
                <p className="text-xs text-slate-200 leading-relaxed">{advisorData.executiveSummary}</p>
                {advisorData.estimatedMonthlySavingsUsd > 0 && (
                  <div className="mt-2 text-xs font-mono font-bold text-emerald-400">
                    Calculated Monthly Savings: ${advisorData.estimatedMonthlySavingsUsd.toFixed(2)}/mo
                  </div>
                )}
              </div>

              {/* Key Recommendations List */}
              {advisorData.keyRecommendations?.length > 0 && (
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Actionable Recommendations</h3>
                  <ul className="space-y-1.5 text-xs text-slate-300 list-disc list-inside">
                    {advisorData.keyRecommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Generated Terraform Snippet */}
              {advisorData.terraformSnippet && (
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs text-slate-400 font-mono">
                    <span className="flex items-center gap-1.5 font-bold text-emerald-400">
                      <Terminal className="w-4 h-4" /> Generated Terraform HCL Code
                    </span>
                    <button
                      onClick={() => copyToClipboard(advisorData.terraformSnippet)}
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-mono flex items-center gap-1"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs font-mono text-emerald-400 overflow-x-auto">
                    <code>{advisorData.terraformSnippet}</code>
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Interactive AI Copilot Chat */}
      <div className="lg:col-span-5 flex flex-col h-[650px] bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        {/* Chat Header */}
        <div className="p-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-purple-950 text-purple-300 border border-purple-800 rounded-lg">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white font-mono">SkyScale Copilot</h3>
              <span className="text-[10px] text-slate-400">Gemini 3.8 Flash · Server-Side</span>
            </div>
          </div>
          {selectedVmContext && (
            <span className="text-[10px] font-mono bg-indigo-950 text-indigo-300 px-2 py-0.5 rounded border border-indigo-800">
              Focus: {selectedVmContext.name}
            </span>
          )}
        </div>

        {/* Quick Suggestion Chips */}
        <div className="p-2.5 bg-slate-950/60 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto text-[11px] scrollbar-none">
          <button
            onClick={() => handleSendMessage('How do I migrate my x86 workloads to AWS Graviton3 without downtime?')}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg whitespace-nowrap transition-colors"
          >
            Graviton3 Migration Guide
          </button>
          <button
            onClick={() => handleSendMessage('Explain how to purge unattached EBS volumes via Terraform.')}
            className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg whitespace-nowrap transition-colors"
          >
            Orphan EBS Terraform
          </button>
        </div>

        {/* Chat Messages Body */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs font-sans">
          {chatMessages.map((msg, index) => (
            <div
              key={index}
              className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div
                className={`p-1.5 rounded-lg shrink-0 ${
                  msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-purple-950 text-purple-300 border border-purple-800'
                }`}
              >
                {msg.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              <div
                className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white rounded-tr-none'
                    : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-tl-none font-mono text-[11px]'
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>
              </div>
            </div>
          ))}

          {loadingChat && (
            <div className="flex items-center gap-2 text-slate-400 text-xs font-mono">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
              <span>SkyScale Copilot is thinking...</span>
            </div>
          )}
        </div>

        {/* Chat Input Bar */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2">
          <input
            type="text"
            placeholder="Ask about cloud instances, FinOps, Terraform, Graviton..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!inputMessage.trim() || loadingChat}
            className="p-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
