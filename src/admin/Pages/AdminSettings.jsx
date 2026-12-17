import { useEffect, useState } from 'react'
import { BookOpen, Check, CheckCircle2, KeyRound, Landmark, Lock, Mail, Pencil, Phone, User, X } from 'lucide-react'
import { apiRequest, getStoredSession, setStoredSession } from '../../utils/api'

export default function AdminSettings({ onNavigateHome }) {
    const [adminProfile, setAdminProfile] = useState({
        name: 'أ. د. عبد الرحمن المنصور',
        email: 'عبدالرحمن.المنصور@المكتبة.السعودية',
        phone: '0501234567',
    })
    const [librarySettings, setLibrarySettings] = useState({
        libraryName: 'المكتبة الأكاديمية المركزية',
        loanDuration: '14',
    })

    const [toastMessage, setToastMessage] = useState('')
    const [passwordModalOpen, setPasswordModalOpen] = useState(false)
    const [passwordForm, setPasswordForm] = useState({
        current: '',
        next: '',
        confirm: '',
    })
    const [passwordError, setPasswordError] = useState('')

    useEffect(() => {
        let active = true
        async function loadSettings() {
            try {
                const data = await apiRequest('/api/admin/settings')
                if (!active) return
                if (data.profile) setAdminProfile(data.profile)
                if (data.library) setLibrarySettings(data.library)
            } catch {
                // ignore
            }
        }
        loadSettings()
        return () => {
            active = false
        }
    }, [])

    const triggerToast = (msg) => {
        setToastMessage(msg)
        setTimeout(() => {
            setToastMessage('')
        }, 3500)
    }

    const handleProfileSave = async (e) => {
        e.preventDefault()
        try {
            const data = await apiRequest('/api/admin/profile', {
                method: 'PUT',
                body: JSON.stringify(adminProfile),
            })
            const current = getStoredSession()
            if (current && data.profile) {
                setStoredSession({
                    ...current,
                    name: data.profile.name,
                    email: data.profile.email,
                    phone: data.profile.phone,
                })
            }
            triggerToast('تم حفظ التعديلات بنجاح')
        } catch (err) {
            triggerToast(err.message)
        }
    }

    const handleLibrarySave = async (e) => {
        e.preventDefault()
        try {
            await apiRequest('/api/admin/settings', {
                method: 'PUT',
                body: JSON.stringify(librarySettings),
            })
            triggerToast('تم حفظ إعدادات المكتبة بنجاح')
        } catch (err) {
            triggerToast(err.message)
        }
    }

    const handlePasswordSubmit = async (e) => {
        e.preventDefault()
        if (passwordForm.next !== passwordForm.confirm) {
            setPasswordError('كلمة المرور الجديدة وتأكيدها غير متطابقتين')
            return
        }
        try {
            await apiRequest('/api/auth/change-password', {
                method: 'POST',
                body: JSON.stringify({
                    current: passwordForm.current,
                    next: passwordForm.next,
                }),
            })
            setPasswordError('')
            setPasswordModalOpen(false)
            setPasswordForm({ current: '', next: '', confirm: '' })
            triggerToast('تم تغيير كلمة المرور بنجاح')
        } catch (err) {
            setPasswordError(err.message)
        }
    }

    return (
        <div className="p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {/* رأس الصفحة ومسار التصفح */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                <div>
                    <nav className="flex items-center gap-2 text-[13px] font-medium text-[#414848] mb-3">
                        <button
                            type="button"
                            onClick={onNavigateHome}
                            className="hover:text-[#073434] transition-colors cursor-pointer"
                        >
                            الرئيسية
                        </button>
                        <span className="text-[#c0c8c7]">/</span>
                        <span className="text-[#073434] font-semibold">الإعدادات</span>
                    </nav>
                    <h1 className="text-[32px] text-[#101e1b] font-semibold tracking-tight">الإعدادات</h1>
                    <p className="text-[15px] text-[#414848] mt-1">
                        إدارة بيانات الحساب والإعدادات الأساسية للمكتبة
                    </p>
                </div>

                {toastMessage && (
                    <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-[#c0ebe9] text-[#00201f] shadow-sm">
                        <CheckCircle2 className="w-5 h-5 text-[#073434] shrink-0" />
                        <span className="text-[13px] font-semibold">{toastMessage}</span>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* القسم الأول: بيانات المسؤول */}
                <section className="lg:col-span-7 bg-white rounded-2xl p-8 shadow-sm relative overflow-hidden">
                    <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-[#073434]/5 blur-2xl pointer-events-none" />

                    <div className="flex items-center gap-4 mb-8 relative">
                        <div className="w-12 h-12 rounded-xl bg-[#c0ebe9] text-[#073434] flex items-center justify-center shrink-0">
                            <User className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-[20px] text-[#101e1b] font-semibold">بيانات المسؤول</h2>
                            <p className="text-[13px] text-[#414848]">
                                تحديث المعلومات الشخصية وبيانات التواصل الخاصة بحسابك
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleProfileSave} className="space-y-6 relative">
                        <div>
                            <label className="block text-[13px] font-medium text-[#101e1b] mb-2">الاسم</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    required
                                    value={adminProfile.name}
                                    onChange={(e) =>
                                        setAdminProfile((prev) => ({ ...prev, name: e.target.value }))
                                    }
                                    className="w-full h-12 px-4 pl-11 rounded-lg bg-[#e7f7f2] text-[#101e1b] text-[15px] focus:outline-none focus:bg-white focus:shadow-md transition-all"
                                />
                                <Pencil className="w-4 h-4 text-[#414848] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[13px] font-medium text-[#101e1b] mb-2">
                                البريد الإلكتروني
                            </label>
                            <div className="relative">
                                <input
                                    type="email"
                                    required
                                    value={adminProfile.email}
                                    onChange={(e) =>
                                        setAdminProfile((prev) => ({ ...prev, email: e.target.value }))
                                    }
                                    className="w-full h-12 px-4 pl-11 rounded-lg bg-[#e7f7f2] text-[#101e1b] text-[15px] focus:outline-none focus:bg-white focus:shadow-md transition-all"
                                />
                                <Mail className="w-4 h-4 text-[#414848] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[13px] font-medium text-[#101e1b] mb-2">
                                رقم الهاتف
                            </label>
                            <div className="relative">
                                <input
                                    type="tel"
                                    required
                                    value={adminProfile.phone}
                                    onChange={(e) =>
                                        setAdminProfile((prev) => ({ ...prev, phone: e.target.value }))
                                    }
                                    className="w-full h-12 px-4 pl-11 rounded-lg bg-[#e7f7f2] text-[#101e1b] text-[15px] focus:outline-none focus:bg-white focus:shadow-md transition-all text-right"
                                />
                                <Phone className="w-4 h-4 text-[#414848] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                        </div>

                        <div className="pt-4 flex flex-wrap items-center justify-between gap-4">
                            <button
                                type="submit"
                                className="h-12 px-7 rounded-lg bg-[#234b4a] hover:bg-[#316760] text-white text-[15px] font-semibold transition-all shadow-sm flex items-center gap-2 cursor-pointer"
                            >
                                <Check className="w-5 h-5" />
                                <span>حفظ التعديلات</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setPasswordError('')
                                    setPasswordModalOpen(true)
                                }}
                                className="h-12 px-5 rounded-lg bg-[#e1f1ec] hover:bg-[#c0ebe9] text-[#073434] text-[15px] font-semibold transition-all flex items-center gap-2 cursor-pointer"
                            >
                                <Lock className="w-4 h-4" />
                                <span>تغيير كلمة المرور</span>
                            </button>
                        </div>
                    </form>
                </section>

                {/* القسم الثاني: إعدادات المكتبة */}
                <section className="lg:col-span-5 bg-white rounded-2xl p-8 shadow-sm relative overflow-hidden">
                    <div className="absolute -bottom-12 -right-12 w-40 h-40 rounded-full bg-[#316760]/5 blur-2xl pointer-events-none" />

                    <div className="flex items-center gap-4 mb-8 relative">
                        <div className="w-12 h-12 rounded-xl bg-[#b3ebe1] text-[#366c65] flex items-center justify-center shrink-0">
                            <Landmark className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-[20px] text-[#101e1b] font-semibold">إعدادات المكتبة</h2>
                            <p className="text-[13px] text-[#414848]">
                                الضوابط الأساسية والهوية المعتمدة للمكتبة
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleLibrarySave} className="space-y-6 relative">
                        <div>
                            <label className="block text-[13px] font-medium text-[#101e1b] mb-2">
                                اسم المكتبة
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    required
                                    value={librarySettings.libraryName}
                                    onChange={(e) =>
                                        setLibrarySettings((prev) => ({
                                            ...prev,
                                            libraryName: e.target.value,
                                        }))
                                    }
                                    className="w-full h-12 px-4 pl-11 rounded-lg bg-[#e7f7f2] text-[#101e1b] text-[15px] focus:outline-none focus:bg-white focus:shadow-md transition-all"
                                />
                                <BookOpen className="w-4 h-4 text-[#414848] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[13px] font-medium text-[#101e1b] mb-2">
                                مدة الإعارة الافتراضية بالأيام
                            </label>
                            <div className="relative">
                                <input
                                    type="number"
                                    min="1"
                                    max="14"
                                    required
                                    value={librarySettings.loanDuration}
                                    onChange={(e) =>
                                        setLibrarySettings((prev) => ({
                                            ...prev,
                                            loanDuration: e.target.value,
                                        }))
                                    }
                                    className="w-full h-12 px-4 pl-16 rounded-lg bg-[#e7f7f2] text-[#101e1b] text-[15px] focus:outline-none focus:bg-white focus:shadow-md transition-all"
                                />
                                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#414848] bg-[#e1f1ec] px-2 py-1 rounded">
                                    يوماً
                                </span>
                            </div>
                            <p className="text-[13px] text-[#414848] mt-2">
                                تُطبق هذه المدة تلقائياً عند تسجيل أي عملية إعارة جديدة (بحد أقصى 14 يوماً).
                            </p>
                        </div>

                        <div className="pt-4">
                            <button
                                type="submit"
                                className="w-full h-12 px-6 rounded-lg bg-[#234b4a] hover:bg-[#316760] text-white text-[15px] font-semibold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <Check className="w-5 h-5" />
                                <span>حفظ الإعدادات</span>
                            </button>
                        </div>
                    </form>
                </section>
            </div>

            {/* Modal: تغيير كلمة المرور */}
            {passwordModalOpen && (
                <div
                    onClick={() => setPasswordModalOpen(false)}
                    className="fixed inset-0 bg-[#253330]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-y-auto max-h-[90vh]"
                    >
                        <div className="px-6 py-5 bg-[#e7f7f2] flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-[#234b4a] text-white flex items-center justify-center shrink-0">
                                    <KeyRound className="w-5 h-5" />
                                </div>
                                <h3 className="text-[20px] text-[#101e1b] font-semibold">تغيير كلمة المرور</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPasswordModalOpen(false)}
                                className="w-9 h-9 rounded-lg hover:bg-[#e1f1ec] text-[#414848] flex items-center justify-center cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handlePasswordSubmit} className="p-6 space-y-5">
                            <div>
                                <label className="block text-[13px] font-medium text-[#101e1b] mb-2">
                                    كلمة المرور الحالية
                                </label>
                                <input
                                    type="password"
                                    required
                                    value={passwordForm.current}
                                    onChange={(e) =>
                                        setPasswordForm((prev) => ({ ...prev, current: e.target.value }))
                                    }
                                    className="w-full h-12 px-4 rounded-lg bg-[#e7f7f2] text-[#101e1b] text-[15px] focus:outline-none focus:bg-white focus:shadow-md transition-all"
                                />
                            </div>
                            <div>
                                <label className="block text-[13px] font-medium text-[#101e1b] mb-2">
                                    كلمة المرور الجديدة
                                </label>
                                <input
                                    type="password"
                                    required
                                    value={passwordForm.next}
                                    onChange={(e) =>
                                        setPasswordForm((prev) => ({ ...prev, next: e.target.value }))
                                    }
                                    className="w-full h-12 px-4 rounded-lg bg-[#e7f7f2] text-[#101e1b] text-[15px] focus:outline-none focus:bg-white focus:shadow-md transition-all"
                                />
                            </div>
                            <div>
                                <label className="block text-[13px] font-medium text-[#101e1b] mb-2">
                                    تأكيد كلمة المرور الجديدة
                                </label>
                                <input
                                    type="password"
                                    required
                                    value={passwordForm.confirm}
                                    onChange={(e) =>
                                        setPasswordForm((prev) => ({ ...prev, confirm: e.target.value }))
                                    }
                                    className="w-full h-12 px-4 rounded-lg bg-[#e7f7f2] text-[#101e1b] text-[15px] focus:outline-none focus:bg-white focus:shadow-md transition-all"
                                />
                            </div>

                            {passwordError && (
                                <p className="text-[13px] text-[#ba1a1a] bg-[#ffdad6] px-3.5 py-2 rounded-lg">
                                    {passwordError}
                                </p>
                            )}

                            <div className="pt-3 flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setPasswordModalOpen(false)}
                                    className="h-11 px-5 rounded-lg bg-[#e1f1ec] hover:bg-[#dcece7] text-[#414848] text-[15px] font-semibold cursor-pointer"
                                >
                                    إلغاء
                                </button>
                                <button
                                    type="submit"
                                    className="h-11 px-6 rounded-lg bg-[#234b4a] hover:bg-[#316760] text-white text-[15px] font-semibold shadow-sm cursor-pointer"
                                >
                                    تغيير كلمة المرور
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
