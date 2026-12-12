// "After": rebuilt against DESIGN.md (stack: tailwind). One accent, no effects, real copy, TODOs for missing proof.
import { FileText, MessageCircle, BookOpen, Package, Check } from 'lucide-react'
import type { ReactNode } from 'react'

function Button({ variant, children, href }: { variant: 'primary' | 'secondary'; children: ReactNode; href: string }) {
  const base = 'inline-flex min-h-[44px] items-center justify-center rounded-lg px-5 text-base font-medium transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600'
  const look = variant === 'primary' ? 'bg-brand-600 text-white hover:bg-brand-700' : 'border border-stone-300 text-stone-800 hover:bg-stone-100'
  return <a href={href} className={`${base} ${look}`}>{children}</a>
}

function Feature({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <li className="flex gap-4 border-t border-stone-200 py-5">
      <span className="mt-0.5 text-stone-700">{icon}</span>
      <div>
        <h3 className="text-base font-semibold text-stone-900">{title}</h3>
        <p className="mt-1 text-base text-stone-600">{text}</p>
      </div>
    </li>
  )
}

function BillPreview() {
  const items = [['Aashirvaad Atta 5kg', 1, 285], ['Tata Salt 1kg', 2, 28], ['Fortune Oil 1L', 1, 165]] as const
  const total = items.reduce((s, [, q, p]) => s + q * p, 0)
  return (
    <figure className="w-full max-w-sm rounded-lg border border-stone-200 bg-white p-5" aria-label="Example bill">
      <div className="flex items-baseline justify-between">
        <p className="font-semibold text-stone-900">Sri Ganesh Stores</p>
        <p className="text-sm text-stone-600">Bill #1042</p>
      </div>
      <p className="text-sm text-stone-600">GSTIN 33ABCDE1234F1Z5 · Example data</p>
      <table className="mt-4 w-full text-sm text-stone-800">
        <tbody>
          {items.map(([n, q, p]) => (
            <tr key={n} className="border-t border-stone-100"><td className="py-2">{n}</td><td className="py-2 text-right">×{q}</td><td className="py-2 text-right">₹{q * p}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex justify-between border-t border-stone-200 pt-3 font-semibold text-stone-900"><span>Total incl. GST</span><span className="text-brand-700">₹{total}</span></div>
      <p className="mt-4 flex items-center gap-2 text-sm text-stone-600"><Check size={16} strokeWidth={1.75} className="text-brand-600" /> Sent on WhatsApp</p>
    </figure>
  )
}

export default function App() {
  const icon = { size: 20, strokeWidth: 1.75 }
  return (
    <div className="min-h-screen bg-canvas font-sans text-stone-900">
      <header className="mx-auto flex max-w-page items-center justify-between px-5 py-4">
        <span className="text-lg font-semibold">BillBuddy</span>
        <a href="#login" className="inline-flex min-h-[44px] items-center px-2 text-base text-stone-700 hover:text-stone-900">Log in</a>
      </header>

      <main className="mx-auto max-w-page px-5">
        <section className="grid items-center gap-10 py-12 md:grid-cols-2 md:py-16">
          <div>
            <h1 className="text-[28px] font-semibold leading-tight md:text-[40px]">Make a GST bill in 30 seconds. Send it on WhatsApp.</h1>
            <p className="mt-4 text-base text-stone-600 md:text-lg">BillBuddy replaces the bill book at your counter. Add items, print or share the bill, and see today's sales on your phone.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="primary" href="#trial">Start 14-day free trial</Button>
              <Button variant="secondary" href="#demo">See a sample bill</Button>
            </div>
            <p className="mt-3 text-sm text-stone-600">Only your phone number. No card needed.</p>
          </div>
          <BillPreview />
        </section>

        <section className="py-12 md:py-16">
          <h2 className="text-xl font-semibold md:text-[28px]">What it does at the counter</h2>
          <ul className="mt-6 grid md:grid-cols-2 md:gap-x-12">
            <Feature icon={<FileText {...icon} />} title="GST bills" text="Correct tax on every line, with your GSTIN and shop name printed." />
            <Feature icon={<MessageCircle {...icon} />} title="WhatsApp sharing" text="The customer gets the bill as a PDF on WhatsApp. No paper needed." />
            <Feature icon={<BookOpen {...icon} />} title="Udhaar book" text="Track credit per customer and send a polite reminder when it is due." />
            <Feature icon={<Package {...icon} />} title="Stock alerts" text="See which items are running low before the weekly wholesale trip." />
          </ul>
        </section>

        <section className="border-t border-stone-200 py-12 md:py-16">
          <h2 className="text-xl font-semibold md:text-[28px]">What shop owners say</h2>
          {/* TODO(user): add one real customer quote with permission, or remove this section. */}
          <p className="mt-4 rounded-lg border border-dashed border-stone-300 p-5 text-base text-stone-600">TODO: a real quote from a shop owner, with their name and shop.</p>
        </section>
      </main>
    </div>
  )
}
