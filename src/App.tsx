/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Loader2, Play, CheckCircle2, XCircle, Code2, Layers, Cpu, Wrench } from "lucide-react";
import { runCompiler, CompilerStage } from "./lib/compiler";
import { MultiStageConfig } from "./lib/schema";

export default function App() {
  const [prompt, setPrompt] = useState("Build a CRM with login, contacts, dashboard, role-based access, and premium plan with payments. Admins can see analytics.");
  const [status, setStatus] = useState<"idle" | "running" | "success" | "error">("idle");
  const [currentStage, setCurrentStage] = useState<CompilerStage | "">("");
  const [details, setDetails] = useState("");
  const [result, setResult] = useState<MultiStageConfig | null>(null);

  const handleCompile = async () => {
    if (!prompt.trim()) return;
    setStatus("running");
    setResult(null);
    setCurrentStage("Intent Extraction");
    setDetails("Initializing compiler pipeline...");

    try {
      const config = await runCompiler(prompt, (stage, msg) => {
        setCurrentStage(stage);
        setDetails(msg);
      });
      setResult(config);
      setStatus("success");
    } catch (e: any) {
      setDetails(e.message || "An error occurred.");
      setStatus("error");
    }
  };

  const PipelineStep = ({ stage, icon: Icon, active, completed, error }: any) => (
    <div className={`flex items-center gap-3 p-3 rounded-lg border \${active ? 'border-indigo-500 bg-indigo-50/50' : completed ? 'border-emerald-200 bg-emerald-50/30' : error ? 'border-red-200 bg-red-50' : 'border-gray-100 bg-gray-50/50'}`}>
      <div className={`p-2 rounded-md \${active ? 'bg-indigo-100 text-indigo-600' : completed ? 'bg-emerald-100 text-emerald-600' : error ? 'bg-red-100 text-red-600' : 'bg-gray-200 text-gray-400'}`}>
        <Icon size={18} />
      </div>
      <div>
        <p className={`text-sm font-medium \${active ? 'text-indigo-900' : completed ? 'text-emerald-900' : error ? 'text-red-900' : 'text-gray-500'}`}>{stage}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">AI Compiler Pipeline</h1>
          <p className="text-slate-500">Natural language → structured config → validated → executable</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Input & Progress */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Input Box */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
              <label className="block text-sm font-semibold text-slate-700">System Intent Prompt</label>
              <textarea 
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full h-32 p-3 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none"
                placeholder="Describe the software you want to build..."
                disabled={status === "running"}
              />
              <button 
                onClick={handleCompile}
                disabled={status === "running" || !prompt.trim()}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 px-4 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {status === "running" ? <Loader2 className="animate-spin" size={18} /> : <Play size={18} />}
                {status === "running" ? "Compiling..." : "Run Compiler"}
              </button>
            </div>

            {/* Pipeline Status */}
            {(status !== "idle" || currentStage) && (
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                <h3 className="text-sm font-semibold text-slate-700">Pipeline Execution</h3>
                <div className="space-y-3">
                  <PipelineStep 
                    stage="Intent Extraction" 
                    icon={Cpu} 
                    active={currentStage === "Intent Extraction"} 
                    completed={["System Design", "Schema Generation", "Refinement", "Validation & Repair", "Done"].includes(currentStage)} 
                  />
                  <PipelineStep 
                    stage="System Design" 
                    icon={Layers} 
                    active={currentStage === "System Design"} 
                    completed={["Schema Generation", "Refinement", "Validation & Repair", "Done"].includes(currentStage)} 
                  />
                  <PipelineStep 
                    stage="Schema Generation" 
                    icon={Code2} 
                    active={currentStage === "Schema Generation"} 
                    completed={["Refinement", "Validation & Repair", "Done"].includes(currentStage)} 
                  />
                  <PipelineStep 
                    stage="Refinement & Sync" 
                    icon={CheckCircle2} 
                    active={currentStage === "Refinement"} 
                    completed={["Validation & Repair", "Done"].includes(currentStage)} 
                  />
                  <PipelineStep 
                    stage="Validation & Repair Engine" 
                    icon={Wrench} 
                    active={currentStage === "Validation & Repair"} 
                    completed={currentStage === "Done"}
                    error={currentStage === "Error"}
                  />
                </div>
                {details && (
                  <div className="mt-4 p-3 bg-slate-50 border border-slate-100 rounded-lg">
                    <p className="text-xs text-slate-600 font-mono leading-relaxed">{details}</p>
                  </div>
                )}
              </div>
            )}
            
          </div>

          {/* Right Column: Output */}
          <div className="lg:col-span-2">
            <div className="bg-slate-900 rounded-2xl shadow-xl border border-slate-800 h-[600px] flex flex-col overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 bg-slate-950 border-b border-slate-800">
                <div className="w-3 h-3 rounded-full bg-red-500/20 border border-red-500/50"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500/20 border border-yellow-500/50"></div>
                <div className="w-3 h-3 rounded-full bg-green-500/20 border border-green-500/50"></div>
                <span className="ml-2 text-xs font-mono text-slate-400">output.json</span>
              </div>
              
              <div className="flex-1 overflow-auto p-4 bg-slate-900">
                {status === "idle" && !result && (
                  <div className="h-full flex items-center justify-center text-slate-500 text-sm font-mono">
                    Output will appear here after compilation.
                  </div>
                )}
                {status === "running" && (
                  <div className="h-full flex flex-col items-center justify-center text-indigo-400 space-y-4">
                    <Loader2 className="animate-spin w-8 h-8" />
                    <span className="text-sm font-mono animate-pulse">Compiling modules...</span>
                  </div>
                )}
                {status === "error" && (
                  <div className="text-red-400 font-mono text-sm whitespace-pre-wrap">
                    Compilation Failed:
                    <br/><br/>
                    {details}
                  </div>
                )}
                {status === "success" && result && (
                  <pre className="text-emerald-400 font-mono text-xs md:text-sm leading-relaxed whitespace-pre pl-2">
                    {JSON.stringify(result, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
