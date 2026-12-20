import { useState } from 'react'

interface SettingPanelProps {
  onClose: () => void
}

export default function SettingPanel({ onClose }: SettingPanelProps) {
  const [bgmOn, setBgmOn] = useState(true)
  const [soundEnabled, setSoundEnabled] = useState(true)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-80 rounded-xl border border-white/30 bg-slate-900/95 p-6 text-sm text-white space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-purple-300">⚙ Settings</h3>
          <button onClick={onClose} className="rounded p-1 hover:bg-white/10">
            ✕
          </button>
        </div>

        <label className="flex cursor-pointer items-center gap-2 hover:bg-white/5 px-2 py-1 rounded">
          <input
            type="checkbox"
            checked={bgmOn}
            onChange={(e) => setBgmOn(e.target.checked)}
            className="accent-purple-500 w-4 h-4"
          />
          BGM {bgmOn ? '▶' : '⏸'}
        </label>

        <label className="flex cursor-pointer items-center gap-2 hover:bg-white/5 px-2 py-1 rounded">
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(e) => setSoundEnabled(e.target.checked)}
            className="accent-purple-500 w-4 h-4"
          />
          Sound Effects {soundEnabled ? '🔊' : '🔇'}
        </label>

        <label className="flex cursor-pointer items-center gap-2 hover:bg-white/5 px-2 py-1 rounded">
          <input
            type="checkbox"
            defaultChecked
            className="accent-purple-500 w-4 h-4"
          />
          Touch Target ≥ 44px
        </label>

        <p className="text-white/40 text-xs mt-2 leading-relaxed">
          Prohibits mouse scrolling & right-click.
          Ensures consistent game interaction.
        </p>
      </div>
    </div>
  )
}
