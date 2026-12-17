import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import libraryBG from '../assets/Library.jpeg'
import { Landmark, Languages, BookOpen, User, Lock, Eye, EyeOff, HelpCircle, ArrowLeft, UserPlus, Info, X, Mail, Send, Clock, ShieldCheck } from 'lucide-react'
import { MdOutlineLocalLibrary, MdLockReset } from "react-icons/md";
import OtpModal from '../Components/OtpModal'
import { apiRequest } from '../utils/api'

export default function Login() {
    const navigate = useNavigate()
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loginErrors, setLoginErrors] = useState({ username: '', password: '' })
    const [isLoggingIn, setIsLoggingIn] = useState(false)
    const [showForgotModal, setShowForgotModal] = useState(false)
    const [forgotStep, setForgotStep] = useState('email') // 'email' | 'reset'
    const [forgotInput, setForgotInput] = useState('')
    const [forgotEmail, setForgotEmail] = useState('')
    const [forgotOtp, setForgotOtp] = useState('')
    const [forgotNewPassword, setForgotNewPassword] = useState('')
    const [forgotConfirmPassword, setForgotConfirmPassword] = useState('')
    const [showForgotPassword, setShowForgotPassword] = useState(false)
    const [forgotLoading, setForgotLoading] = useState(false)
    const [forgotSecondsLeft, setForgotSecondsLeft] = useState(75)
    const [forgotError, setForgotError] = useState('')
    const [showOtpModal, setShowOtpModal] = useState(false)

    useEffect(() => {
        if (!showForgotModal || forgotStep !== 'reset') return
        const interval = setInterval(() => {
            setForgotSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
        }, 1000)
        return () => clearInterval(interval)
    }, [showForgotModal, forgotStep])

    const closeForgotModal = () => {
        setShowForgotModal(false)
        setForgotStep('email')
        setForgotError('')
        setForgotOtp('')
        setForgotNewPassword('')
        setForgotConfirmPassword('')
    }
    const [otpData, setOtpData] = useState({
        email: '',
        phone: '',
        channel: 'gmail',
        target: '',
        role: 'user',
    })

    const handleLoginSubmit = async (e) => {
        e.preventDefault()
        const errors = {
            username: username.trim() ? '' : 'يرجى إدخال اسم المستخدم أو البريد الإلكتروني',
            password: password.trim() ? '' : 'يرجى إدخال كلمة المرور',
        }
        setLoginErrors(errors)
        if (errors.username || errors.password) return

        try {
            setIsLoggingIn(true)
            const data = await apiRequest('/api/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    identifier: username.trim(),
                    password,
                }),
            })
            setOtpData({
                email: data.email,
                phone: data.phone || '',
                channel: data.channel || 'gmail',
                target: data.target || data.email,
                role: data.role,
            })
            setShowOtpModal(true)
        } catch (err) {
            setLoginErrors({ username: '', password: err.message })
        } finally {
            setIsLoggingIn(false)
        }
    }

    const handleForgotSubmit = async (e) => {
        e.preventDefault()
        if (!forgotInput.trim()) {
            setForgotError('يرجى إدخال البريد الإلكتروني أو اسم المستخدم')
            return
        }
        try {
            setForgotLoading(true)
            const data = await apiRequest('/api/auth/forgot-password', {
                method: 'POST',
                body: JSON.stringify({ identifier: forgotInput.trim() }),
            })
            setForgotError('')
            setForgotEmail(data.email)
            setForgotOtp('')
            setForgotSecondsLeft(75)
            setForgotStep('reset')
        } catch (err) {
            setForgotError(err.message)
        } finally {
            setForgotLoading(false)
        }
    }

    const handleResendForgotOtp = async () => {
        if (forgotSecondsLeft > 0 || !forgotEmail) return
        try {
            setForgotLoading(true)
            await apiRequest('/api/auth/forgot-password', {
                method: 'POST',
                body: JSON.stringify({ identifier: forgotEmail, isResend: true }),
            })
            setForgotError('')
            setForgotSecondsLeft(75)
        } catch (err) {
            setForgotError(err.message)
        } finally {
            setForgotLoading(false)
        }
    }

    const handleResetPasswordSubmit = async (e) => {
        e.preventDefault()
        if (!forgotOtp.trim() || forgotOtp.trim().length !== 6) {
            setForgotError('يرجى إدخال رمز التحقق المكون من 6 أرقام')
            return
        }
        if (forgotNewPassword !== forgotConfirmPassword) {
            setForgotError('كلمة المرور وتأكيدها غير متطابقين')
            return
        }
        try {
            setForgotLoading(true)
            const data = await apiRequest('/api/auth/reset-password', {
                method: 'POST',
                body: JSON.stringify({
                    email: forgotEmail,
                    code: forgotOtp.trim(),
                    newPassword: forgotNewPassword,
                }),
            })
            closeForgotModal()
            setForgotInput('')
            navigate('/password-changed', {
                state: { email: data.email, updatedAt: data.updatedAt },
            })
        } catch (err) {
            setForgotError(err.message)
        } finally {
            setForgotLoading(false)
        }
    }
    return (


        <div dir="rtl" className="min-h-screen grid grid-cols-1 lg:grid-cols-[45%_1fr]">
            <div className=" relative hidden lg:flex flex-col justify-between p-12 text-white bg-emerald-950  overflow-hidden">
                <img src={libraryBG} alt="Library Background" className="absolute inset-0 w-full h-full object-cover  " />
                <div className="absolute inset-0 bg-[#1a3f3a]/85 backdrop-blur-[2px]" />
                <div className="absolute inset-0 bg-[radial-gradient(#d8e6e1_1px,transparent_1px)] bg-size-[24px_24px] opacity-10"></div>
                <div className="relative z-10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                            <Landmark className="w-5 h-5" />
                        </div><div>
                            <h2 className="text-sm font-bold">صرح المخطوطات الأكاديمي</h2>
                            <p className="text-xs text-white/70">المكتبة المركزية الوطنية</p>
                        </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs">
                        •البوابة الأكاديمية
                    </span>
                </div>
                {/* النص الرئيسي */}
                <div className="relative z-10 my-auto max-w-md space-y-5">
                    <span className="inline-block px-3 py-1 rounded-md bg-white/20 text-green-200 text-xs font-medium">
                        منظومة التوثيق و الأرشفة الذكية
                    </span>
                    <h1 className="text-4xl font-bold leading-snug">
                        معاََ نحو مكتبة أكثر تنظيماََ وكفاءة
                    </h1>
                    <div className="rounded-full w-24 h-1.5 bg-[#74a39d]/70"></div>
                    <p className="text-sm text-white/80">
                        بيئة رقمية رصينة صُممت لتمكين الباحثين وأمناء المعرفة من فهرسة، استعارة، وصيانة النفائس العلمية وفق أعلى المعايير المؤسسية.
                    </p>
                </div>
                <div className="hidden md:block absolute left-0 inset-y-0 w-12 pointer-events-none z-20">
                    <svg className="h-full w-full fill-white" preserveAspectRatio="none" viewBox="0 0 100 100">
                        <path d="M100 0 C60 20, 20 40, 60 70 C85 90, 95 95, 100 100 Z"></path>
                    </svg>
                </div>
            </div>
            {/* الشريط الفوق */}
            <div className="flex flex-col justify-between bg-white p-6 sm:p-10">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[#1a3f3a]">
                        <MdOutlineLocalLibrary className="w-5 h-5"></MdOutlineLocalLibrary>
                        <span className="text-sm font-bold">إدارة الفهارس و المقتنيات</span>
                    </div>
                    <button type="button" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer">
                        <Languages className="w-4 h-4" />
                        <span>English</span>
                    </button>
                </div>
                {/* العنوان */}
                <div className="my-auto mx-auto w-full max-w-md space-y-6">
                    <div>
                        <div className="w-14 h-14 rounded-xl bg-teal-50 text-[#1a3f3a] flex items-center justify-center mb-3 ">
                            <BookOpen className="w-7 h-7"></BookOpen>
                        </div>
                        <h2 className="text-2xl font-bold text-slate-900">نظام إدارة المكتبات</h2>
                        <p className="text-xs text-slate-500 mt-1">أدخل الى حسابك للمتابعة والوصول للأصول</p>
                    </div>
                    {/* اسم المستخدم */}
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">اسم المستخدم</label>
                            <div className="relative">
                                <User className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => {
                                        setUsername(e.target.value)
                                        if (loginErrors.username) setLoginErrors((prev) => ({ ...prev, username: '' }))
                                    }}
                                    placeholder="ادخل اسم المستخدم"
                                    className={`w-full pr-10 pl-3 py-2.5 rounded-lg border text-sm focus:outline-none ${
                                        loginErrors.username
                                            ? 'border-red-400 focus:border-red-500'
                                            : 'border-slate-200 focus:border-[#1a3f3a]'
                                    }`}
                                />
                            </div>
                            {loginErrors.username && (
                                <p className="text-xs text-red-500 mt-1">{loginErrors.username}</p>
                            )}
                        </div>
                        {/* Password */}
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label className="text-xs font-semibold text-slate-700">كلمة المرور</label>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setForgotError('')
                                        setShowForgotModal(true)
                                    }}
                                    className="flex items-center gap-1 text-xs text-slate-500 hover:text-[#1a3f3a] cursor-pointer">
                                    <HelpCircle className="w-3.5 h-3.5" />
                                    <span>نسيت كلمة المرور؟</span>
                                </button>
                            </div>
                            <div className="relative">
                                <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value)
                                        if (loginErrors.password) setLoginErrors((prev) => ({ ...prev, password: '' }))
                                    }}
                                    placeholder="أدخل كلمة المرور"
                                    className={`w-full pr-10 pl-10 py-2.5 rounded-lg border text-sm focus:outline-none ${
                                        loginErrors.password
                                            ? 'border-red-400 focus:border-red-500'
                                            : 'border-slate-200 focus:border-[#1a3f3a]'
                                    }`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                            {loginErrors.password && (
                                <p className="text-xs text-red-500 mt-1">{loginErrors.password}</p>
                            )}
                        </div>
                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={isLoggingIn}
                            className="w-full py-2.5 rounded-lg bg-[#1a3f3a] hover:bg-[#14332f] disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition">
                            <span>{isLoggingIn ? 'جاري التحقق...' : 'تسجيل الدخول'}</span>
                            <ArrowLeft className="w-4 h-4" />
                        </button>
                    </form>
                    {/* زرار انشاء حساب جديد */}
                    <div className="relative flex items-center justify-center">
                        <div className="absolute inset-x-0 border-t border-slate-200" />
                        <span className="bg-white px-3 text-xs text-slate-400 whitespace-nowrap relative">
                            إنشاء حساب جديد في النظام
                        </span>
                    </div>
                    {/* زرار حساب مستخدم */}
                    <div>
                        <button
                            type="button"
                            onClick={() => navigate('/register', { state: { role: 'user' } })}
                            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-teal-50/70 hover:bg-teal-50 border border-teal-100 text-xs font-medium text-[#1a3f3a] cursor-pointer transition">
                            <UserPlus className="w-4 h-4" />
                            <span>حساب مستخدم</span>
                        </button>
                    </div>
                    {/* تنبيه */}
                    <div className=" flex items-start gap-2.5 p-3.5 rounded-lg bg-teal-50/50 border border-teal-100/80 text-xs text-slate-600 leading-relaxed">
                        <Info className="w-4 h-4 text-[#1a3f3a] shrink-0 mt-0.5" />
                        <p>
                            للباحثين والزوار الجدد: يتطلب الوصول إلى أرشيف المخطوطات الرقمية تصريحًا مسبقًا من إدارة الفهرسة المركزية.
                        </p>
                    </div>
                </div>
            </div>
                {showForgotModal && (
                    <div
                        onClick={() => setShowForgotModal(false)}
                        className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="relative w-full max-w-md bg-white rounded-2xl shadow-xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto"
                        >
                            <button
                                type="button"
                                onClick={closeForgotModal}
                                className="absolute top-5 left-5 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>

                            <div className="text-center space-y-2">
                                <div className="w-12 h-12 rounded-xl bg-[#e6f1ee] text-[#1a3f3a] flex items-center justify-center mx-auto">
                                    {forgotStep === 'email' ? (
                                        <MdLockReset className="w-6 h-6" />
                                    ) : (
                                        <ShieldCheck className="w-6 h-6" />
                                    )}
                                </div>
                                <h3 className="text-lg font-bold text-slate-900">
                                    {forgotStep === 'email' ? 'استعادة كلمة المرور' : 'تعيين كلمة مرور جديدة'}
                                </h3>
                                <p className="text-xs text-slate-500 leading-relaxed">
                                    {forgotStep === 'email'
                                        ? 'أدخل بريدك الإلكتروني الأكاديمي أو اسم المستخدم المسجل وسنرسل لك رمز التحقق على Gmail.'
                                        : `أدخل رمز التحقق المرسل إلى ${forgotEmail} ثم اكتب كلمة المرور الجديدة.`}
                                </p>
                            </div>

                            {forgotStep === 'email' ? (
                                <form onSubmit={handleForgotSubmit} className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                            البريد الإلكتروني أو اسم المستخدم
                                        </label>
                                        <div className="relative">
                                            <Mail className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                dir="ltr"
                                                value={forgotInput}
                                                onChange={(e) => {
                                                    setForgotInput(e.target.value)
                                                    if (forgotError) setForgotError('')
                                                }}
                                                placeholder="example@gmail.com"
                                                className={`w-full pr-10 pl-3 py-2.5 rounded-lg border text-sm text-left focus:outline-none ${
                                                    forgotError
                                                        ? 'border-red-400 focus:border-red-500'
                                                        : 'border-slate-200 focus:border-[#1a3f3a]'
                                                }`}
                                            />
                                        </div>
                                        {forgotError && (
                                            <p className="text-xs text-red-500 mt-1">{forgotError}</p>
                                        )}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={forgotLoading}
                                        className="w-full py-2.5 rounded-lg bg-[#1a3f3a] hover:bg-[#14332f] disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition"
                                    >
                                        <span>{forgotLoading ? 'جاري الإرسال...' : 'إرسال رمز التحقق'}</span>
                                        <Send className="w-4 h-4" />
                                    </button>
                                </form>
                            ) : (
                                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                            رمز التحقق (6 أرقام)
                                        </label>
                                        <input
                                            type="text"
                                            dir="ltr"
                                            maxLength={6}
                                            inputMode="numeric"
                                            value={forgotOtp}
                                            onChange={(e) => {
                                                setForgotOtp(e.target.value.replace(/\D/g, ''))
                                                if (forgotError) setForgotError('')
                                            }}
                                            placeholder="000000"
                                            className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:border-[#1a3f3a] text-center tracking-[0.4em] font-bold text-base focus:outline-none"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                            كلمة المرور الجديدة
                                        </label>
                                        <div className="relative">
                                            <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                                            <input
                                                type={showForgotPassword ? 'text' : 'password'}
                                                dir="ltr"
                                                value={forgotNewPassword}
                                                onChange={(e) => {
                                                    setForgotNewPassword(e.target.value)
                                                    if (forgotError) setForgotError('')
                                                }}
                                                placeholder="••••••••"
                                                className="w-full pr-10 pl-10 py-2.5 rounded-lg border border-slate-200 focus:border-[#1a3f3a] text-sm text-left focus:outline-none"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowForgotPassword((p) => !p)}
                                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                            >
                                                {showForgotPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                        <p className="text-[11px] text-slate-400 mt-1">
                                            8 أحرف على الأقل، حرف كبير وصغير، رقم، ورمز خاص
                                        </p>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                                            تأكيد كلمة المرور الجديدة
                                        </label>
                                        <input
                                            type={showForgotPassword ? 'text' : 'password'}
                                            dir="ltr"
                                            value={forgotConfirmPassword}
                                            onChange={(e) => {
                                                setForgotConfirmPassword(e.target.value)
                                                if (forgotError) setForgotError('')
                                            }}
                                            placeholder="••••••••"
                                            className="w-full px-3 py-2.5 rounded-lg border border-slate-200 focus:border-[#1a3f3a] text-sm text-left focus:outline-none"
                                        />
                                    </div>

                                    {forgotError && (
                                        <p className="text-xs text-red-500">{forgotError}</p>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={forgotLoading}
                                        className="w-full py-2.5 rounded-lg bg-[#1a3f3a] hover:bg-[#14332f] disabled:opacity-60 text-white text-sm font-medium cursor-pointer transition"
                                    >
                                        {forgotLoading ? 'جاري التحديث...' : 'تأكيد وتغيير كلمة المرور'}
                                    </button>

                                    <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                                        <button
                                            type="button"
                                            disabled={forgotSecondsLeft > 0 || forgotLoading}
                                            onClick={handleResendForgotOtp}
                                            className="text-[#1a3f3a] font-medium hover:underline cursor-pointer disabled:opacity-45 disabled:no-underline disabled:cursor-not-allowed"
                                        >
                                            إعادة إرسال الرمز
                                        </button>
                                        <span>•</span>
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 text-slate-600 font-mono">
                                            <Clock className="w-3 h-3" />
                                            {String(Math.floor(forgotSecondsLeft / 60)).padStart(2, '0')}:
                                            {String(forgotSecondsLeft % 60).padStart(2, '0')}
                                        </span>
                                    </div>
                                </form>
                            )}

                            <button
                                type="button"
                                onClick={closeForgotModal}
                                className="w-full text-center text-xs text-slate-500 hover:text-[#1a3f3a] cursor-pointer"
                            >
                                العودة لتسجيل الدخول
                            </button>
                        </div>
                    </div>
                )}
            {showOtpModal && (
                <OtpModal
                    isOpen={showOtpModal}
                    onClose={() => setShowOtpModal(false)}
                    email={otpData.email}
                    phone={otpData.phone}
                    channel={otpData.channel}
                    target={otpData.target}
                    role={otpData.role}
                />
            )}
        </div>
    )
}
