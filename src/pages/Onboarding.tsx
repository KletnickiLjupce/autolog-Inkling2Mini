import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowLeft, Gauge, DollarSign, CalendarDays, Check } from 'lucide-react'
import { useApp } from '@/store/AppContext'
import type { Units, Currency, AppData } from '@/types'
import { Button, Label, Field } from '@/components/ui'
import { cn } from '@/lib/utils'

const currencies: { value: Currency; label: string; symbol: string }[] = [
  { value: 'EUR', label: 'Euro', symbol: '€' },
  { value: 'USD', label: 'US Dollar', symbol: '$' },
  { value: 'GBP', label: 'British Pound', symbol: '£' },
  { value: 'MKD', label: 'Macedonian Denar', symbol: 'ден' },
  { value: 'CHF', label: 'Swiss Franc', symbol: 'CHF' },
  { value: 'JPY', label: 'Japanese Yen', symbol: '¥' },
  { value: 'CAD', label: 'Canadian Dollar', symbol: 'C$' },
  { value: 'AUD', label: 'Australian Dollar', symbol: 'A$' },
]

const dateFormats: { value: AppData['dateFormat']; label: string }[] = [
  { value: 'dd/mm/yyyy', label: 'DD/MM/YYYY' },
  { value: 'mm/dd/yyyy', label: 'MM/DD/YYYY' },
  { value: 'yyyy-mm-dd', label: 'YYYY-MM-DD' },
]

export default function Onboarding() {
  const { data, setUnits, setCurrency, setDateFormat, setOnboarded } = useApp()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [units, setLocalUnits] = useState<Units>(data.units)
  const [currency, setLocalCurrency] = useState<Currency>(data.currency)
  const [dateFormat, setLocalDateFormat] = useState<AppData['dateFormat']>(data.dateFormat)

  const finish = () => {
    setUnits(units)
    setCurrency(currency)
    setDateFormat(dateFormat)
    setOnboarded(true)
    navigate('/garage/new')
  }

  const steps = [
    { title: 'Units', icon: Gauge, subtitle: 'How do you like to track distance?' },
    { title: 'Currency', icon: DollarSign, subtitle: 'Which currency do you use?' },
    { title: 'Date format', icon: CalendarDays, subtitle: 'How should dates be shown?' },
  ]

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg">
        <div className="flex items-center justify-between mb-6">
          <div className="text-xs font-bold uppercase tracking-widest text-ink-faint">Onboarding · {step + 1} of {steps.length}</div>
          <button onClick={() => { setOnboarded(true); navigate('/') }} className="text-xs text-ink-faint hover:text-accent transition-colors font-semibold">Skip</button>
        </div>

        {/* progress dots */}
        <div className="flex gap-2 mb-8">
          {steps.map((_, i) => (
            <div key={i} className={cn('h-1.5 flex-1 rounded-full transition-all', i <= step ? 'bg-accent' : 'bg-surface-muted')} />
          ))}
        </div>

        {step === 0 && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-extrabold text-ink mb-1">Choose units</h2>
            <p className="text-sm text-ink-muted mb-6">Distances will be stored internally in kilometres and shown in your preferred unit.</p>
            <div className="grid grid-cols-2 gap-3">
              {(['km', 'mi'] as Units[]).map((u) => (
                <button key={u} onClick={() => setLocalUnits(u)} className={cn('h-32 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all', units === u ? 'border-accent bg-accent/10' : 'border-surface-border bg-surface-raised hover:border-ink-faint')}>
                  <span className="text-3xl font-extrabold text-ink">{u === 'km' ? 'km' : 'mi'}</span>
                  <span className="text-xs text-ink-muted">{u === 'km' ? 'Kilometres' : 'Miles'}</span>
                  {units === u && <Check className="h-5 w-5 text-accent" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-extrabold text-ink mb-1">Choose currency</h2>
            <p className="text-sm text-ink-muted mb-6">All costs will be displayed in this currency.</p>
            <div className="grid grid-cols-2 gap-3 max-h-[52vh] overflow-y-auto pr-1">
              {currencies.map((c) => (
                <button key={c.value} onClick={() => setLocalCurrency(c.value)} className={cn('h-20 rounded-2xl border-2 flex items-center gap-3 px-4 transition-all', currency === c.value ? 'border-accent bg-accent/10' : 'border-surface-border bg-surface-raised hover:border-ink-faint')}>
                  <span className="h-9 w-9 rounded-xl bg-surface-muted flex items-center justify-center text-sm font-bold text-ink">{c.symbol}</span>
                  <span className="flex-1 text-left">
                    <span className="block text-sm font-bold text-ink">{c.value}</span>
                    <span className="block text-[11px] text-ink-faint">{c.label}</span>
                  </span>
                  {currency === c.value && <Check className="h-4 w-4 text-accent" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-extrabold text-ink mb-1">Choose date format</h2>
            <p className="text-sm text-ink-muted mb-6">Dates will be shown in this format across the app.</p>
            <div className="space-y-3">
              {dateFormats.map((f) => (
                <button key={f.value} onClick={() => setLocalDateFormat(f.value)} className={cn('w-full h-16 rounded-2xl border-2 flex items-center justify-between px-5 transition-all', dateFormat === f.value ? 'border-accent bg-accent/10' : 'border-surface-border bg-surface-raised hover:border-ink-faint')}>
                  <span className="text-base font-bold text-ink tabular">{f.label}</span>
                  {dateFormat === f.value && <Check className="h-5 w-5 text-accent" />}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-3 mt-8">
          {step > 0 && (
            <Button variant="secondary" onClick={() => setStep(step - 1)}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          )}
          {step < steps.length - 1 ? (
            <Button className="flex-1" size="lg" onClick={() => setStep(step + 1)}>
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button className="flex-1" size="lg" onClick={finish}>
              Add my first vehicle <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
