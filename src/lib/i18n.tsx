import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Language = 'en' | 'hi' | 'mr'
type Key = 'dashboard' | 'explore' | 'volunteers' | 'appointments' | 'transport' | 'getHelp' | 'tasks' | 'verification' | 'signIn' | 'createAccount' | 'notifications' | 'caughtUp' | 'profile' | 'largeText' | 'language' | 'communityVolunteers' | 'findDoctor' | 'requestBlood' | 'requestMedicine' | 'askSupport' | 'welcome' | 'accessibility'
const words: Record<Language, Record<Key, string>> = {
  en: { dashboard: 'Dashboard', explore: 'Explore', volunteers: 'Volunteers', appointments: 'Appointments', transport: 'Transport', getHelp: 'Get help', tasks: 'Tasks', verification: 'Verification', signIn: 'Sign in', createAccount: 'Create account', notifications: 'Notifications', caughtUp: "You're all caught up.", profile: 'Profile menu', largeText: 'Larger text', language: 'Language', communityVolunteers: 'Community volunteers', findDoctor: 'Find a doctor', requestBlood: 'Request blood', requestMedicine: 'Request medicine', askSupport: 'Ask for support', welcome: 'Welcome to CareBridge', accessibility: 'Accessibility' },
  hi: { dashboard: 'डैशबोर्ड', explore: 'खोजें', volunteers: 'स्वयंसेवक', appointments: 'अपॉइंटमेंट', transport: 'परिवहन', getHelp: 'मदद लें', tasks: 'कार्य', verification: 'सत्यापन', signIn: 'साइन इन', createAccount: 'खाता बनाएँ', notifications: 'सूचनाएँ', caughtUp: 'आपकी सभी सूचनाएँ देख ली गई हैं।', profile: 'प्रोफ़ाइल मेनू', largeText: 'बड़ा टेक्स्ट', language: 'भाषा', communityVolunteers: 'समुदाय के स्वयंसेवक', findDoctor: 'डॉक्टर खोजें', requestBlood: 'रक्त का अनुरोध', requestMedicine: 'दवा का अनुरोध', askSupport: 'सहायता माँगें', welcome: 'केयरब्रिज में आपका स्वागत है', accessibility: 'सुगम्यता' },
  mr: { dashboard: 'डॅशबोर्ड', explore: 'शोधा', volunteers: 'स्वयंसेवक', appointments: 'अपॉइंटमेंट', transport: 'वाहतूक', getHelp: 'मदत मिळवा', tasks: 'कामे', verification: 'पडताळणी', signIn: 'साइन इन', createAccount: 'खाते तयार करा', notifications: 'सूचना', caughtUp: 'तुमच्या सर्व सूचना पाहिल्या आहेत.', profile: 'प्रोफाइल मेनू', largeText: 'मोठा मजकूर', language: 'भाषा', communityVolunteers: 'समुदाय स्वयंसेवक', findDoctor: 'डॉक्टर शोधा', requestBlood: 'रक्ताची विनंती', requestMedicine: 'औषधांची विनंती', askSupport: 'मदत मागा', welcome: 'केअरब्रिजमध्ये आपले स्वागत आहे', accessibility: 'सुलभता' },
}
interface I18n { language: Language; setLanguage: (language: Language) => void; t: (key: Key) => string; largeText: boolean; setLargeText: (value: boolean) => void }
const Context = createContext<I18n | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => (localStorage.getItem('carebridge-language') as Language) || 'en')
  const [largeText, setLargeText] = useState(() => localStorage.getItem('carebridge-large-text') === 'true')
  useEffect(() => { localStorage.setItem('carebridge-language', language); document.documentElement.lang = language }, [language])
  useEffect(() => { localStorage.setItem('carebridge-large-text', String(largeText)); document.documentElement.dataset.textSize = largeText ? 'large' : 'normal' }, [largeText])
  const value = useMemo(() => ({ language, setLanguage, t: (key: Key) => words[language][key], largeText, setLargeText }), [language, largeText])
  return <Context.Provider value={value}>{children}</Context.Provider>
}
export function useI18n() { const value = useContext(Context); if (!value) throw new Error('useI18n must be used inside I18nProvider'); return value }
