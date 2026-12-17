import { useEffect, useState } from 'react'
import libraryBG from '../../assets/Library.jpeg'
import { apiRequest, clearStoredSession, getStoredSession } from '../../utils/api'
import BooksManagement from './BooksManagement'
import UsersManagement from './UsersManagement'
import BorrowingManagement from './BorrowingManagement'
import AdminSettings from './AdminSettings'
import {
    AlertTriangle,
    ArrowLeft,
    ArrowLeftRight,
    Bell,
    BookmarkCheck,
    BookOpen,
    Calendar,
    Landmark,
    LayoutGrid,
    LogOut,
    Menu,
    PlusSquare,
    RefreshCw,
    Settings,
    UserPlus,
    Users,
    X,
} from 'lucide-react'
import { MdOutlineLocalLibrary } from 'react-icons/md'

const ADMIN_NAV_ITEMS = [
    { id: 'dashboard', label: 'الرئيسية', icon: LayoutGrid },
    { id: 'books', label: 'إدارة الكتب والتصنيفات', icon: BookOpen },
    { id: 'users', label: 'إدارة المستخدمين', icon: Users },
    { id: 'borrowing', label: 'إدارة الإعارة والإرجاع وسجل العمليات', icon: RefreshCw },
    { id: 'settings', label: 'الإعدادات', icon: Settings },
]

const RECENT_OPERATIONS = []

const HEADER_TITLES = {
    dashboard: 'نظام إدارة المكتبات - لوحة تحكم المسؤول',
    books: 'نظام إدارة المكتبات - لوحة تحكم المسؤول',
    users: 'نظام إدارة المكتبات - لوحة تحكم المسؤول',
    borrowing: 'الرئيسية / إدارة الإعارة والإرجاع',
    settings: 'الرئيسية / الإعدادات',
}

const INITIAL_ADMIN_NOTIFICATIONS = []

export default function AdminDashboard() {
    const storedAdmin = getStoredSession()
    const adminName = storedAdmin?.name || 'أ. د. عبد الرحمن المنصور'
    const adminInitials = adminName
        .replace(/أ\.|د\./g, '')
        .trim()
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join('.') || 'ع.م'

    const [activeNav, setActiveNav] = useState('dashboard')
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [showNotifications, setShowNotifications] = useState(false)
    const [notifications, setNotifications] = useState(INITIAL_ADMIN_NOTIFICATIONS)
    const [stats, setStats] = useState({
        totalBooks: 0,
        totalUsers: 0,
        activeLoans: 0,
        overdueLoans: 0,
    })
    const [recentOperations, setRecentOperations] = useState(RECENT_OPERATIONS)

    const unreadCount = notifications.filter((n) => n.unread).length

    useEffect(() => {
        let active = true
        async function loadDashboard() {
            try {
                const [dashRes, notifRes] = await Promise.all([
                    apiRequest('/api/admin/dashboard'),
                    apiRequest('/api/notifications'),
                ])
                if (!active) return
                if (dashRes.stats) setStats(dashRes.stats)
                if (dashRes.recentOperations) setRecentOperations(dashRes.recentOperations)
                if (notifRes.notifications) setNotifications(notifRes.notifications)
            } catch {
                // fallback to initial state if needed
            }
        }
        if (activeNav === 'dashboard') {
            loadDashboard()
        }
        return () => {
            active = false
        }
    }, [activeNav])

    const handleMarkAllRead = async () => {
        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
        try {
            await apiRequest('/api/notifications/read-all', { method: 'PATCH' })
        } catch {
            // ignore
        }
    }

    const handleLogout = () => {
        clearStoredSession()
        window.location.href = '/'
    }

    return (
        <div dir="rtl" className="min-h-screen bg-[#edfdf8] text-[#101e1b]">
            {/* قائمة الجوال الجانبية */}
            {mobileMenuOpen && (
                <div
                    onClick={() => setMobileMenuOpen(false)}
                    className="lg:hidden fixed inset-0 z-50 bg-black/30 backdrop-blur-[1px] flex"
                >
                    <aside
                        onClick={(e) => e.stopPropagation()}
                        className="w-72 max-w-[85vw] h-full bg-white flex flex-col justify-between shadow-xl overflow-y-auto"
                    >
                        <div className="flex flex-col">
                            <div className="p-6 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-[#234b4a] text-white flex items-center justify-center shrink-0">
                                        <MdOutlineLocalLibrary className="w-5 h-5" />
                                    </div>
                                    <div className="flex flex-col text-right">
                                        <span className="text-[14px] font-semibold text-[#101e1b]">
                                            نظام إدارة المكتبات
                                        </span>
                                        <span className="text-[11px] text-[#414848]">
                                            لوحة تحكم المسؤول
                                        </span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="p-1.5 rounded-lg text-[#414848] hover:bg-[#dcece7] cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <nav className="flex flex-col gap-1 px-4 mt-2">
                                {ADMIN_NAV_ITEMS.map((item) => {
                                    const Icon = item.icon
                                    const isActive = activeNav === item.id
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => {
                                                setActiveNav(item.id)
                                                setMobileMenuOpen(false)
                                            }}
                                            className={`flex items-center gap-4 px-4 py-2.5 rounded-lg text-[13px] font-medium transition-all text-right cursor-pointer ${
                                                isActive
                                                    ? 'bg-[#234b4a] text-white shadow-sm font-semibold'
                                                    : 'text-[#414848] hover:bg-[#dcece7] hover:text-[#101e1b]'
                                            }`}
                                        >
                                            <Icon className="w-5 h-5 shrink-0" />
                                            <span>{item.label}</span>
                                        </button>
                                    )
                                })}
                            </nav>
                        </div>

                        <div className="p-4">
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="w-full flex items-center gap-4 px-4 py-2.5 rounded-lg text-[#ba1a1a] hover:bg-[#ffdad6] hover:text-[#93000a] text-[13px] font-medium transition-all cursor-pointer"
                            >
                                <LogOut className="w-5 h-5 shrink-0" />
                                <span>تسجيل الخروج</span>
                            </button>
                        </div>
                    </aside>
                </div>
            )}

            {/* القائمة الجانبية الثابتة (يمين) */}
            <aside className="hidden lg:flex fixed right-0 top-0 h-full w-72 bg-white z-50 flex-col justify-between shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
                <div className="flex flex-col">
                    <div className="p-6 flex items-center gap-4">
                        <div className="w-11 h-11 rounded-lg bg-[#234b4a] text-white flex items-center justify-center shrink-0">
                            <MdOutlineLocalLibrary className="w-6 h-6" />
                        </div>
                        <div className="flex flex-col text-right">
                            <span className="text-[15px] leading-6 text-[#101e1b] font-semibold">
                                نظام إدارة المكتبات
                            </span>
                            <span className="text-[11px] leading-4 text-[#414848]">
                                لوحة تحكم المسؤول
                            </span>
                        </div>
                    </div>

                    <nav className="flex flex-col gap-1 px-4 mt-2">
                        {ADMIN_NAV_ITEMS.map((item) => {
                            const Icon = item.icon
                            const isActive = activeNav === item.id
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setActiveNav(item.id)}
                                    className={`flex items-center gap-4 px-4 py-2.5 rounded-lg text-[13px] font-medium transition-all text-right cursor-pointer ${
                                        isActive
                                            ? 'bg-[#234b4a] text-white shadow-sm font-semibold'
                                            : 'text-[#414848] hover:bg-[#dcece7] hover:text-[#101e1b]'
                                    }`}
                                >
                                    <Icon className="w-5 h-5 shrink-0" />
                                    <span>{item.label}</span>
                                </button>
                            )
                        })}
                    </nav>
                </div>

                <div className="p-4">
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-4 px-4 py-2.5 rounded-lg text-[#ba1a1a] hover:bg-[#ffdad6] hover:text-[#93000a] text-[13px] font-medium transition-all cursor-pointer"
                    >
                        <LogOut className="w-5 h-5 shrink-0" />
                        <span>تسجيل الخروج</span>
                    </button>
                </div>
            </aside>

            {/* المحتوى الرئيسي */}
            <div className="lg:pr-72">
                <header className="fixed top-0 right-0 lg:right-72 left-0 z-40 bg-white/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
                    <div className="h-16 w-full px-4 sm:px-6 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3 text-right min-w-0 flex-1">
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen(true)}
                                aria-label="فتح القائمة"
                                className="lg:hidden p-2 rounded-lg text-[#414848] hover:bg-[#dcece7] hover:text-[#101e1b] cursor-pointer"
                            >
                                <Menu className="w-5 h-5" />
                            </button>
                            <span className="text-[14px] sm:text-[15px] font-semibold text-[#101e1b] truncate">
                                {HEADER_TITLES[activeNav]}
                            </span>
                        </div>

                        <div className="flex items-center gap-4 sm:gap-6">
                            <div className="relative">
                                <button
                                    type="button"
                                    aria-label="الإشعارات"
                                    onClick={() => setShowNotifications((prev) => !prev)}
                                    className="relative p-1.5 text-[#414848] hover:text-[#101e1b] transition-colors flex items-center justify-center cursor-pointer"
                                >
                                    <Bell className="w-5 h-5" />
                                    {unreadCount > 0 && (
                                        <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-[#ba1a1a] rounded-full ring-2 ring-white" />
                                    )}
                                </button>

                                {showNotifications && (
                                    <div className="absolute left-0 mt-2 w-80 bg-white border border-[#dcece7] rounded-xl shadow-lg p-3 z-50 space-y-2 text-right">
                                        <div className="flex items-center justify-between pb-2 border-b border-[#e7f7f2]">
                                            <span className="text-[13px] font-semibold text-[#101e1b]">
                                                إشعارات النظام
                                            </span>
                                            {unreadCount > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={handleMarkAllRead}
                                                    className="text-[11px] font-medium text-[#234b4a] hover:underline cursor-pointer"
                                                >
                                                    تحديد الكل كمقروء
                                                </button>
                                            )}
                                        </div>
                                        <div className="space-y-1.5">
                                            {notifications.map((item) => (
                                                <button
                                                    key={item.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setNotifications((prev) =>
                                                            prev.map((n) =>
                                                                n.id === item.id ? { ...n, unread: false } : n
                                                            )
                                                        )
                                                        setActiveNav(item.target)
                                                        setShowNotifications(false)
                                                    }}
                                                    className={`w-full text-right p-2.5 rounded-lg text-[12px] transition-colors cursor-pointer ${
                                                        item.unread
                                                            ? 'bg-[#e7f7f2] font-medium text-[#101e1b]'
                                                            : 'text-[#414848] hover:bg-[#f4fbf8]'
                                                    }`}
                                                >
                                                    <div>{item.title}</div>
                                                    <div className="text-[11px] text-[#414848] mt-0.5">
                                                        {item.time}
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="flex flex-col text-left">
                                    <span className="text-[13px] font-medium text-[#101e1b]">
                                        {adminName}
                                    </span>
                                    <span className="text-[11px] text-[#414848]">
                                        مسؤول النظام الرئيسي
                                    </span>
                                </div>
                                <div className="w-9 h-9 rounded-full bg-[#b3ebe1] text-[#366c65] text-xs font-bold flex items-center justify-center shrink-0">
                                    {adminInitials}
                                </div>
                            </div>
                        </div>
                    </div>
                </header>

                <main className="relative pt-16 bg-[#edfdf8] min-h-screen">
                    {activeNav === 'books' && (
                        <BooksManagement onNavigateHome={() => setActiveNav('dashboard')} />
                    )}
                    {activeNav === 'users' && (
                        <UsersManagement onNavigateHome={() => setActiveNav('dashboard')} />
                    )}
                    {activeNav === 'borrowing' && <BorrowingManagement />}
                    {activeNav === 'settings' && (
                        <AdminSettings onNavigateHome={() => setActiveNav('dashboard')} />
                    )}
                    {activeNav === 'dashboard' && (
                        <div className="flex flex-col w-full p-6 gap-10">
                            {/* 1. بانر ترحيبي أنيق */}
                            <div className="relative overflow-hidden rounded-xl bg-[#234b4a] text-white shadow-sm">
                                <div
                                    className="absolute inset-0 bg-cover bg-center mix-blend-multiply opacity-25"
                                    style={{ backgroundImage: `url(${libraryBG})` }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-l from-[#073434] via-[#234b4a]/95 to-[#234b4a]/85" />
                                <div className="relative z-10 p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                    <div className="flex flex-col gap-1.5 text-right max-w-2xl">
                                        <div className="inline-flex items-center gap-2 self-start px-4 py-1 rounded-full bg-[#b3ebe1]/20 text-[#b3ebe1] mb-1 backdrop-blur-sm">
                                            <Calendar className="w-3.5 h-3.5" />
                                            <span className="text-[11px] font-medium">
                                                اليوم: الثلاثاء، 24 شعبان 1446 هـ | الفصل الدراسي الثاني
                                            </span>
                                        </div>
                                        <h1 className="text-[28px] sm:text-[32px] leading-[1.4] font-semibold text-white tracking-tight">
                                            مرحبًا بك في لوحة تحكم المكتبة
                                        </h1>
                                        <p className="text-[15px] leading-relaxed text-[#a5cecd]">
                                            يمكنك من هنا إدارة جميع جوانب النظام بسهولة وكفاءة ومتابعة النشاط الأكاديمي اليومي.
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-3 self-start md:self-auto bg-white/10 backdrop-blur-md px-6 py-4 rounded-lg">
                                        <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white shrink-0">
                                            <Landmark className="w-5 h-5" />
                                        </div>
                                        <div className="flex flex-col text-right">
                                            <span className="text-[13px] font-medium text-white">
                                                المكتبة المركزية العامة
                                            </span>
                                            <span className="text-[11px] text-[#a5cecd]">
                                                عمادة شؤون المكتبات
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 2. بطاقات الإحصائيات الأربع */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="bg-white rounded-xl p-6 shadow-sm flex flex-col gap-4 justify-between hover:shadow-md transition-shadow">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[13px] font-medium text-[#414848]">
                                            إجمالي الكتب
                                        </span>
                                        <div className="w-10 h-10 rounded-lg bg-[#b3ebe1] text-[#366c65] flex items-center justify-center">
                                            <BookOpen className="w-5 h-5" />
                                        </div>
                                    </div>
                                    <div className="flex flex-col text-right">
                                        <span className="text-[32px] leading-[1.3] text-[#101e1b] font-semibold">
                                            {stats.totalBooks.toLocaleString('en-US')}
                                        </span>
                                        <span className="text-[11px] text-[#414848] mt-1">
                                            كتاب مسجل ومفهرس
                                        </span>
                                    </div>
                                </div>

                                <div className="bg-white rounded-xl p-6 shadow-sm flex flex-col gap-4 justify-between hover:shadow-md transition-shadow">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[13px] font-medium text-[#414848]">
                                            المستخدمون المسجلون
                                        </span>
                                        <div className="w-10 h-10 rounded-lg bg-[#dcece7] text-[#316760] flex items-center justify-center">
                                            <Users className="w-5 h-5" />
                                        </div>
                                    </div>
                                    <div className="flex flex-col text-right">
                                        <span className="text-[32px] leading-[1.3] text-[#101e1b] font-semibold">
                                            {stats.totalUsers.toLocaleString('en-US')}
                                        </span>
                                        <span className="text-[11px] text-[#414848] mt-1">
                                            مستفيد نشط بالمنظومة
                                        </span>
                                    </div>
                                </div>

                                <div className="bg-white rounded-xl p-6 shadow-sm flex flex-col gap-4 justify-between hover:shadow-md transition-shadow">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[13px] font-medium text-[#414848]">
                                            الكتب المستعارة حاليًا
                                        </span>
                                        <div className="w-10 h-10 rounded-lg bg-[#dcece7] text-[#073434] flex items-center justify-center">
                                            <BookmarkCheck className="w-5 h-5" />
                                        </div>
                                    </div>
                                    <div className="flex flex-col text-right">
                                        <span className="text-[32px] leading-[1.3] text-[#101e1b] font-semibold">
                                            {stats.activeLoans.toLocaleString('en-US')}
                                        </span>
                                        <span className="text-[11px] text-[#414848] mt-1">
                                            عملية إعارة سارية
                                        </span>
                                    </div>
                                </div>

                                <div className="bg-white rounded-xl p-6 shadow-sm flex flex-col gap-4 justify-between hover:shadow-md transition-shadow">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[13px] font-medium text-[#414848]">
                                            الكتب المتأخرة في الإرجاع
                                        </span>
                                        <div className="w-10 h-10 rounded-lg bg-[#ffdad6] text-[#ba1a1a] flex items-center justify-center">
                                            <AlertTriangle className="w-5 h-5" />
                                        </div>
                                    </div>
                                    <div className="flex flex-col text-right">
                                        <span className="text-[32px] leading-[1.3] text-[#ba1a1a] font-semibold">
                                            {stats.overdueLoans.toLocaleString('en-US')}
                                        </span>
                                        <span className="text-[11px] text-[#ba1a1a] mt-1">
                                            كتاب تجاوز فترة الإعارة
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* 3. قسم الإجراءات السريعة */}
                            <div className="flex flex-col gap-4">
                                <div className="flex flex-col text-right">
                                    <h2 className="text-[20px] font-medium text-[#101e1b]">إجراءات سريعة</h2>
                                    <p className="text-[13px] text-[#414848]">
                                        الوصول المباشر للعمليات الأكثر تكراراً وإنجاز المهام فورياً
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setActiveNav('books')}
                                        className="group bg-white p-6 rounded-xl shadow-sm hover:shadow-md hover:bg-[#e7f7f2] transition-all flex items-start gap-4 text-right cursor-pointer"
                                    >
                                        <div className="w-12 h-12 rounded-lg bg-[#234b4a] text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                            <PlusSquare className="w-6 h-6" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-[15px] font-semibold text-[#101e1b] group-hover:text-[#073434] transition-colors">
                                                إضافة كتاب
                                            </span>
                                            <span className="text-[13px] text-[#414848]">
                                                تسجيل كتاب جديد وتعيين التصنيف والرقم المعياري
                                            </span>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActiveNav('users')}
                                        className="group bg-white p-6 rounded-xl shadow-sm hover:shadow-md hover:bg-[#e7f7f2] transition-all flex items-start gap-4 text-right cursor-pointer"
                                    >
                                        <div className="w-12 h-12 rounded-lg bg-[#b3ebe1] text-[#366c65] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                            <UserPlus className="w-6 h-6" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-[15px] font-semibold text-[#101e1b] group-hover:text-[#073434] transition-colors">
                                                إضافة مستخدم
                                            </span>
                                            <span className="text-[13px] text-[#414848]">
                                                إنشاء حساب طالب أو باحث جديد في المنظومة
                                            </span>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActiveNav('borrowing')}
                                        className="group bg-white p-6 rounded-xl shadow-sm hover:shadow-md hover:bg-[#e7f7f2] transition-all flex items-start gap-4 text-right cursor-pointer"
                                    >
                                        <div className="w-12 h-12 rounded-lg bg-[#dcece7] text-[#073434] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                            <ArrowLeftRight className="w-6 h-6" />
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-[15px] font-semibold text-[#101e1b] group-hover:text-[#073434] transition-colors">
                                                تسجيل عملية إعارة
                                            </span>
                                            <span className="text-[13px] text-[#414848]">
                                                إتمام إعارة كتاب لمستفيد وتحديد موعد الإرجاع
                                            </span>
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* 4. جدول آخر العمليات */}
                            <div className="bg-white rounded-xl shadow-sm flex flex-col overflow-hidden">
                                <div className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                    <div className="flex flex-col text-right">
                                        <h2 className="text-[20px] font-medium text-[#101e1b]">آخر العمليات</h2>
                                        <p className="text-[13px] text-[#414848]">
                                            أحدث حركات الاستعارة واسترجاع الكتب في المكتبة
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setActiveNav('borrowing')}
                                        className="inline-flex items-center gap-1 text-[13px] font-medium text-[#073434] hover:text-[#316760] transition-colors cursor-pointer"
                                    >
                                        <span>عرض الكل</span>
                                        <ArrowLeft className="w-4 h-4" />
                                    </button>
                                </div>

                                <div className="w-full overflow-x-auto">
                                    <table className="w-full text-right border-collapse">
                                        <thead>
                                            <tr className="bg-[#e7f7f2] text-[#414848] text-[13px]">
                                                <th className="py-4 px-6 font-medium">نوع العملية</th>
                                                <th className="py-4 px-6 font-medium">اسم المستخدم</th>
                                                <th className="py-4 px-6 font-medium">اسم الكتاب</th>
                                                <th className="py-4 px-6 font-medium">التاريخ والوقت</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#e1f1ec] text-[13px] text-[#101e1b]">
                                            {recentOperations.map((op) => {
                                                const isBorrow = op.type === 'إعارة'
                                                const isRejected = op.type === 'مرفوض'
                                                return (
                                                    <tr
                                                        key={op.id}
                                                        className="hover:bg-[#e1f1ec]/50 transition-colors"
                                                    >
                                                        <td className="py-4 px-6 whitespace-nowrap">
                                                            <span
                                                                className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-medium ${
                                                                    isRejected
                                                                        ? 'bg-[#ffdad6] text-[#93000a]'
                                                                        : isBorrow
                                                                          ? 'bg-[#dcece7] text-[#073434]'
                                                                          : 'bg-[#b3ebe1] text-[#366c65]'
                                                                }`}
                                                            >
                                                                <span
                                                                    className={`w-1.5 h-1.5 rounded-full ${
                                                                        isRejected
                                                                            ? 'bg-[#ba1a1a]'
                                                                            : isBorrow
                                                                              ? 'bg-[#073434]'
                                                                              : 'bg-[#316760]'
                                                                    }`}
                                                                />
                                                                {op.type}
                                                            </span>
                                                        </td>
                                                        <td className="py-4 px-6 font-medium text-[#101e1b] whitespace-nowrap">
                                                            {op.user}
                                                        </td>
                                                        <td className="py-4 px-6 text-[#414848]">{op.book}</td>
                                                        <td className="py-4 px-6 text-[#414848] whitespace-nowrap text-[11px]">
                                                            {op.time}
                                                        </td>
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="py-4 px-6 bg-white flex items-center justify-between text-[#414848] text-[11px]">
                                    <span>عرض {recentOperations.length} من أصل {stats.activeLoans} عملية نشطة</span>
                                    <span className="text-[#316760] font-medium">سجل العمليات محدث تلقائيًا</span>
                                </div>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    )
}
