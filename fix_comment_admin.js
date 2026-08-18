const fs = require('fs');

let code = fs.readFileSync('src/components/CommentAdminView.tsx', 'utf8');

// Insert import
if (!code.includes('BatchCommentResponder')) {
  code = code.replace(
    'import { CommentReplyResponse, SavedCommentInteraction } from "../types";',
    'import { CommentReplyResponse, SavedCommentInteraction } from "../types";\nimport { BatchCommentResponder } from "./BatchCommentResponder";'
  );
}

// Insert state
if (!code.includes('const [activeTab, setActiveTab]')) {
  code = code.replace(
    'const [errorMsg, setErrorMsg] = useState<string | null>(null);',
    'const [errorMsg, setErrorMsg] = useState<string | null>(null);\n  const [activeTab, setActiveTab] = useState<"single" | "batch">("single");'
  );
}

// Replace header with tabs
const newHeader = `
      {/* Tabs */}
      <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 w-full max-w-sm mx-auto mb-6">
        <button 
          onClick={() => setActiveTab("single")}
          className={\`flex-1 py-2 text-xs font-bold rounded-lg transition \${activeTab === "single" ? "bg-slate-800 text-white shadow" : "text-slate-400 hover:text-slate-300"}\`}
        >
          بررسی تکی کامنت‌ها
        </button>
        <button 
          onClick={() => setActiveTab("batch")}
          className={\`flex-1 py-2 text-xs font-bold rounded-lg transition \${activeTab === "batch" ? "bg-indigo-600 text-white shadow" : "text-slate-400 hover:text-slate-300"}\`}
        >
          اتوماسیون (اسکن انبوه)
        </button>
      </div>

      {activeTab === "batch" ? (
        <BatchCommentResponder selectedModel={selectedModel} onAddTokens={onAddTokens} />
      ) : (
        <div className="space-y-6">
`;

// Inject into the return block
// Find the place right after the header banner
const searchStr = '      {/* Input Section */}';
code = code.replace(searchStr, newHeader + '\n' + searchStr);

// close the div at the very end
code = code.replace(
  '    </div>\n  );\n};',
  '        </div>\n      )}\n    </div>\n  );\n};'
);

fs.writeFileSync('src/components/CommentAdminView.tsx', code);
