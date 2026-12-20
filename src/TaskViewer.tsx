import React, { useEffect, useState } from 'react';

export const TaskViewer: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [tasks, setTasks] = useState<{ done: boolean; text: string }[]>([]);
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await fetch('/api/tasks');
        const json = await res.json();
        if (!mounted) return;
        setTasks(json.tasks || []);
      } catch {
        // ignore
      }
    };
    load();
    const id = setInterval(load, 1000);
    return () => { mounted = false; clearInterval(id); };
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60">
      <div className="bg-gray-800 text-white rounded-lg shadow-lg p-4 w-[min(90vw,600px)] max-h-[80vh] overflow-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-bold">Debug Task Viewer</h3>
          <button onClick={onClose} className="text-xs px-2 py-1 bg-gray-700 rounded">Close</button>
        </div>
        <div className="mt-3 text-sm">
          {tasks.length === 0 ? <p className="text-gray-400">No tasks found</p> : (
            <ul className="space-y-2">
              {tasks.map((t, i) => (
                <li key={i} className={`p-2 rounded ${t.done ? 'bg-green-900/30' : 'bg-white/5'}`}>
                  <span className="font-mono mr-2">[{t.done ? 'x' : ' '}]</span>
                  <span>{t.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskViewer;
