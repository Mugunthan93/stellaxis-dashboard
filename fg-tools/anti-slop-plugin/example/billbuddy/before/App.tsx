// "Before": typical vibe-coded landing page for a fictional billing app for small shops.
export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-violet-800 text-white">
      <nav className="flex justify-between items-center px-8 py-6 backdrop-blur-md bg-white/10">
        <span className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">✨ BillBuddy</span>
        <button className="px-6 py-2 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 shadow-[0_0_20px_rgba(168,85,247,0.6)]">Get Started</button>
      </nav>
      <section className="text-center py-32 px-6">
        <h1 className="text-6xl font-extrabold bg-gradient-to-r from-fuchsia-400 via-purple-300 to-cyan-300 bg-clip-text text-transparent">Revolutionize Your Billing Experience 🚀</h1>
        <p className="mt-6 text-xl text-gray-400 max-w-2xl mx-auto">Unlock the power of seamless, AI-driven invoicing. Supercharge your business with our cutting-edge, all-in-one platform.</p>
        <div className="mt-10 flex justify-center gap-4">
          <button className="px-8 py-4 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 animate-pulse shadow-[0_0_30px_rgba(99,102,241,0.8)]">Get Started Free</button>
          <button className="px-8 py-4 rounded-full border border-white/30 backdrop-blur-md">Learn More</button>
        </div>
        <p className="mt-8 text-sm text-gray-400">Trusted by 10,000+ happy customers • 10x faster invoicing</p>
      </section>
      <section className="grid md:grid-cols-3 gap-8 px-8 pb-24 max-w-6xl mx-auto">
        {[['⚡', 'Lightning Fast', 'Experience blazing-fast invoicing that elevates your workflow.'], ['🔒', 'Secure', 'Bank-grade security with world-class encryption.'], ['🤖', 'AI-Powered', 'Next-level automation that is a total game-changer.']].map(([i, t, d]) => (
          <div key={t} className="p-8 rounded-3xl bg-white/10 backdrop-blur-md shadow-2xl border border-white/20">
            <div className="text-4xl mb-4">{i}</div>
            <h3 className="text-xl font-bold">{t}</h3>
            <p className="mt-2 text-gray-400">{d}</p>
          </div>
        ))}
      </section>
      <section className="text-center pb-24 px-8">
        <h2 className="text-4xl font-bold">What Our Customers Say 💬</h2>
        <div className="mt-10 p-8 rounded-3xl bg-white/10 backdrop-blur-md max-w-2xl mx-auto shadow-xl">
          <p className="text-lg italic">"BillBuddy is a total game-changer! It transformed the way we do business."</p>
          <p className="mt-4 text-gray-400">— John Doe, CEO at Acme Inc</p>
        </div>
        <button className="mt-12 px-10 py-4 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 shadow-[0_0_30px_rgba(168,85,247,0.6)]">Get Started Today 🎉</button>
      </section>
    </div>
  )
}
