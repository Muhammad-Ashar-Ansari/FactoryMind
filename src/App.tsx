import {
  Factory,
  Activity,
  Cpu,
  CheckCircle2,
} from 'lucide-react'

function App() {
  return (
    <main className="min-h-screen bg-[#080d17] flex items-center justify-center p-6">
      <div className="text-center max-w-3xl w-full">

        <div className="flex justify-center mb-6">
          <div className="bg-teal-500/10 border border-teal-500/30 rounded-2xl p-5">
            <Factory size={56} className="text-teal-400" />
          </div>
        </div>

        <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
          Factory<span className="text-teal-400">Mind</span>
        </h1>

        <p className="text-slate-400 mt-4 text-lg">
          AI-Powered Industrial Digital Twin
        </p>

        <p className="text-slate-500 mt-2">
          Simulate. Monitor. Predict. Optimize.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-12">

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <Activity
              className="text-teal-400 mx-auto mb-3"
              size={30}
            />
            <h2 className="font-semibold">
              Monitoring
            </h2>
            <p className="text-slate-500 text-sm mt-2">
              Planned
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <Factory
              className="text-blue-400 mx-auto mb-3"
              size={30}
            />
            <h2 className="font-semibold">
              Digital Twin
            </h2>
            <p className="text-slate-500 text-sm mt-2">
              Planned
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <Cpu
              className="text-purple-400 mx-auto mb-3"
              size={30}
            />
            <h2 className="font-semibold">
              AI Engine
            </h2>
            <p className="text-slate-500 text-sm mt-2">
              Planned
            </p>
          </div>

        </div>

        <div className="flex items-center justify-center gap-2 mt-12 text-emerald-400">
          <CheckCircle2 size={18} />
          <span className="text-sm">
            Frontend initialized successfully
          </span>
        </div>

        <p className="text-slate-600 text-xs mt-8">
          FactoryMind v0.1.0 • Development Build
        </p>

      </div>
    </main>
  )
}

export default App