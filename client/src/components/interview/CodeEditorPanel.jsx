import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Play, Terminal } from 'lucide-react';
import { interviewService } from '../../services/interviewService';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../hooks/useToast';

const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript (Node.js)' },
  { id: 'python', label: 'Python 3' },
  { id: 'java', label: 'Java' },
  { id: 'cpp', label: 'C++' },
];

export default function CodeEditorPanel({
  socket,
  roomToken,
  code,
  setCode,
  language,
  setLanguage,
}) {
  const { darkMode } = useTheme();
  const toast = useToast();
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState(null);

  useEffect(() => {
    if (!socket) return;

    const onCodeChange = ({ code: incoming }) => {
      setCode(incoming);
    };
    const onLanguageChange = ({ language: incomingLang }) => {
      setLanguage(incomingLang);
    };
    const onOutput = ({ output: incomingOutput }) => {
      setOutput(incomingOutput);
    };

    socket.on('code:change', onCodeChange);
    socket.on('code:language', onLanguageChange);
    socket.on('code:output', onOutput);

    return () => {
      socket.off('code:change', onCodeChange);
      socket.off('code:language', onLanguageChange);
      socket.off('code:output', onOutput);
    };
  }, [socket, setCode, setLanguage]);

  const handleCodeEdit = (value) => {
    const nextCode = value ?? '';
    setCode(nextCode);
    socket?.emit('code:change', { roomToken, code: nextCode });
  };

  const handleLanguageSelect = (e) => {
    const nextLang = e.target.value;
    setLanguage(nextLang);
    socket?.emit('code:language', { roomToken, language: nextLang });
  };

  const handleRun = async () => {
    setRunning(true);
    try {
      const result = await interviewService.executeCode({ language, code, stdin: '' });
      setOutput(result);
      socket?.emit('code:output', { roomToken, output: result });
    } catch (err) {
      toast.error(err, 'Failed to execute code');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold">Shared Code Editor</span>
          <select
            value={language}
            onChange={handleLanguageSelect}
            aria-label="Select programming language"
            className="input-field w-auto py-1 text-xs"
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleRun}
          disabled={running}
          className="btn-primary py-1.5 px-3 text-xs"
        >
          <Play className="h-3.5 w-3.5" />
          <span>{running ? 'Running...' : 'Run Code'}</span>
        </button>
      </div>

      <div className="h-[360px] w-full">
        <Editor
          height="100%"
          language={language === 'cpp' ? 'cpp' : language}
          theme={darkMode ? 'vs-dark' : 'vs-light'}
          value={code}
          onChange={handleCodeEdit}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            automaticLayout: true,
            tabSize: 2,
          }}
        />
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 p-3 font-mono text-xs min-h-[110px] max-h-44 overflow-y-auto">
        <div className="flex items-center justify-between text-slate-400 mb-1.5">
          <span className="inline-flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5" /> Output Console
          </span>
          {output && (
            <span>
              {output.status} • {output.executionTime} ({output.runner})
            </span>
          )}
        </div>
        {output ? (
          <>
            {output.stdout && <pre className="whitespace-pre-wrap text-emerald-400">{output.stdout}</pre>}
            {output.stderr && <pre className="whitespace-pre-wrap text-red-400">{output.stderr}</pre>}
            {!output.stdout && !output.stderr && <span className="text-slate-500">(No output)</span>}
          </>
        ) : (
          <span className="text-slate-500">Click &quot;Run Code&quot; to execute in sandbox.</span>
        )}
      </div>
    </div>
  );
}
