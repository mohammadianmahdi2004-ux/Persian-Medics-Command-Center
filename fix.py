import os

with open('src/components/CommentAdminView.tsx', 'r') as f:
    code = f.read()

# Insert import
if 'BatchCommentResponder' not in code:
    code = code.replace(
        'import { CommentReplyResponse, SavedCommentInteraction } from "../types";',
        'import { CommentReplyResponse, SavedCommentInteraction } from "../types";\nimport { BatchCommentResponder } from "./BatchCommentResponder";'
    )

# Insert state
if 'const [activeTab, setActiveTab]' not in code:
    code = code.replace(
        'const [errorMsg, setErrorMsg] = useState<string | null>(null);',
        'const [errorMsg, setErrorMsg] = useState<string | null>(null);\n  const [activeTab, setActiveTab] = useState<"single" | "batch">("single");'
    )

new_header = """
      {/* Tabs */}
      <div className="flex bg-slate-900 border border-slate-800 rounded-xl p-1 w-full max-w-sm mx-auto mb-6">
        <button 
          onClick={() => setActiveTab("single")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${activeTab === "single" ? "bg-slate-800 text-white shadow" : "text-slate-400 hover:text-slate-300"}`}
        >
          بررسی تکی کامنت‌ها
        </button>
        <button 
          onClick={() => setActiveTab("batch")}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${activeTab === "batch" ? "bg-indigo-600 text-white shadow" : "text-slate-400 hover:text-slate-300"}`}
        >
          اتوماسیون (اسکن انبوه)
        </button>
      </div>

      {activeTab === "batch" ? (
        <BatchCommentResponder selectedModel={selectedModel} onAddTokens={onAddTokens} />
      ) : (
        <div className="space-y-6">
"""

search_str = '      {/* Input Section */}'
if 'BatchCommentResponder selectedModel' not in code:
    code = code.replace(search_str, new_header + '\n' + search_str)
    
    code = code.replace(
        '    </div>\n  );\n};\n',
        '        </div>\n      )}\n    </div>\n  );\n};\n'
    )

with open('src/components/CommentAdminView.tsx', 'w') as f:
    f.write(code)
