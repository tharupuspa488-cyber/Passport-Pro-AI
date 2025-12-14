import React from 'react';
import { AlertCircle, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { ComplianceResult } from '../types';

interface ComplianceBadgeProps {
  loading: boolean;
  result: ComplianceResult | null;
  onCheck: () => void;
}

export const ComplianceBadge: React.FC<ComplianceBadgeProps> = ({ loading, result, onCheck }) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center p-4 bg-blue-50 border border-blue-100 rounded-lg animate-pulse">
        <RefreshCw className="w-5 h-5 text-blue-500 animate-spin mr-2" />
        <span className="text-blue-700 font-medium">Analyzing photo with AI...</span>
      </div>
    );
  }

  if (!result) {
    return (
      <button
        onClick={onCheck}
        className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors font-medium shadow-sm"
      >
        <RefreshCw className="w-5 h-5" />
        Run AI Compliance Check
      </button>
    );
  }

  const isGood = result.score >= 80;

  return (
    <div className={`rounded-xl border p-5 ${isGood ? 'bg-green-50 border-green-200' : 'bg-amber-50 border-amber-200'}`}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          {isGood ? (
            <CheckCircle className="w-8 h-8 text-green-600" />
          ) : (
            <XCircle className="w-8 h-8 text-amber-600" />
          )}
          <div>
            <h3 className={`text-lg font-bold ${isGood ? 'text-green-800' : 'text-amber-800'}`}>
              {isGood ? 'Passport Ready' : 'Attention Needed'}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-sm font-semibold px-2 py-0.5 rounded-full ${isGood ? 'bg-green-200 text-green-800' : 'bg-amber-200 text-amber-800'}`}>
                Score: {result.score}/100
              </span>
            </div>
          </div>
        </div>
        <button onClick={onCheck} className="text-sm text-slate-500 hover:text-slate-800 underline">
          Re-check
        </button>
      </div>

      <div className="space-y-3">
        {result.issues.length > 0 && (
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">Issues Detected</span>
            <ul className="space-y-1">
              {result.issues.map((issue, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  {issue}
                </li>
              ))}
            </ul>
          </div>
        )}
        
        {result.suggestions.length > 0 && (
            <div>
             <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 block">How to Fix</span>
             <ul className="space-y-1">
               {result.suggestions.map((sug, idx) => (
                 <li key={idx} className="text-sm text-slate-600 pl-6 relative">
                   <span className="absolute left-1.5 top-1.5 w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                   {sug}
                 </li>
               ))}
             </ul>
           </div>
        )}

        {isGood && result.issues.length === 0 && (
          <p className="text-sm text-green-700">
            This photo looks excellent! It meets most standard requirements.
          </p>
        )}
      </div>
    </div>
  );
};
