import { useEffect, useState } from 'react'
import libraryBG from '../../assets/Library.jpeg'
import { apiRequest } from '../../utils/api'
import {
    INITIAL_BORROW_HISTORY,
    INITIAL_BORROWS,
    INITIAL_RESERVATIONS,
    READER_BOOKS,
} from '../data/booksData'
import BookDetailModal from '../Components/BookDetailModal'
import {
    AlertCircle,
    AlertTriangle,
    ArrowLeft,
    Bell,
    Bookmark,
    BookOpen,
    CheckCircle2,
    Clock,
    Heart,
    LogOut,
    Search,
    User,
} from 'lucide-react'

const READER_NAV = [
    { id: 'home', label: 'الرئيسية' },
    { id: 'explore', label: 'استكشاف الكتب' },
    { id: 'borrows', label: 'استعاراتي' },
    { id: 'reservations', label: 'حجوزاتي' },
    { id: 'favorites', label: 'المفضلة' },
]

const HERO_CATEGORIES = ['الأدب العربي', 'التاريخ الإسلامي', 'الفلسفة والمنطق', 'العمارة والفنون']
const EXPLORE_CATEGORIES = ['الكل', 'الأدب', 'التاريخ', 'الفلسفة', 'العمارة']

function getStoredUser() {
    try {
        const raw = sessionStorage.getItem('library_user')
        if (!raw) return { name: 'القارئ', email: '', role: 'user' }
        return JSON.parse(raw)
    } catch {
        return { name: 'القارئ', email: '', role: 'user' }
    }
}

export default function Dashboard() {
    const user = getStoredUser()
    const userName = user.name || 'القارئ'
    const initials = userName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')

    const [activeSection, setActiveSection] = useState('home')
    const [books, setBooks] = useState(READER_BOOKS)
    const [borrows, setBorrows] = useState(INITIAL_BORROWS)
    const [borrowHistory, setBorrowHistory] = useState(INITIAL_BORROW_HISTORY)
    const [reservations, setReservations] = useState(INITIAL_RESERVATIONS)
    const [selectedBook, setSelectedBook] = useState(null)
    const favoritesStorageKey = `library_favorites_${user.email || 'guest'}`
    const [favoriteIds, setFavoriteIds] = useState(() => {
        try {
            const saved = localStorage.getItem(`library_favorites_${user.email || 'guest'}`)
            return saved ? JSON.parse(saved) : []
        } catch {
            return []
        }
    })

    // Notifications & Toast
    const [showNotifications, setShowNotifications] = useState(false)
    const [notifications, setNotifications] = useState([])
    const [hasOverdue, setHasOverdue] = useState(false)
    const [toast, setToast] = useState(null)

    const unreadCount = notifications.filter((n) => n.unread).length

    useEffect(() => {
        let active = true
        async function loadReaderData() {
            try {
                const [booksRes, borrowsRes, resRes, notifRes] = await Promise.all([
                    apiRequest('/api/books'),
                    apiRequest('/api/my/borrowings'),
                    apiRequest('/api/my/reservations'),
                    apiRequest('/api/notifications'),
                ])
                if (!active) return
                setBooks(booksRes.books || [])
                setBorrows(borrowsRes.active || [])
                setBorrowHistory(borrowsRes.history || [])
                setHasOverdue(Boolean(borrowsRes.hasOverdue))
                setReservations(resRes.reservations || [])
                setNotifications(notifRes.notifications || [])
            } catch (err) {
                if (active) setToast({ message: err.message, type: 'error' })
            }
        }
        loadReaderData()
        return () => {
            active = false
        }
    }, [])

    // Hero search
    const [heroSearch, setHeroSearch] = useState('')

    // Explore filters
    const [exploreSearch, setExploreSearch] = useState('')
    const [onlyAvailable, setOnlyAvailable] = useState(false)
    const [selectedCategory, setSelectedCategory] = useState('الكل')
    const [selectedLanguages, setSelectedLanguages] = useState(['العربية', 'الإنجليزية'])
    const [sortBy, setSortBy] = useState('newest')

    // Borrows tab
    const [borrowsTab, setBorrowsTab] = useState('current')

    const triggerToast = (message, type = 'success') => {
        setToast({ message, type })
        setTimeout(() => setToast(null), 3800)
    }

    const saveFavoriteIds = (nextIds) => {
        setFavoriteIds(nextIds)
        try {
            localStorage.setItem(favoritesStorageKey, JSON.stringify(nextIds))
        } catch {
            // ignore storage errors
        }
    }

    const toggleFavorite = (book) => {
        if (!book) return
        const exists = favoriteIds.includes(book.id)
        if (exists) {
            saveFavoriteIds(favoriteIds.filter((id) => id !== book.id))
            triggerToast(`تمت إزالة "${book.title}" من المفضلة`)
        } else {
            saveFavoriteIds([...favoriteIds, book.id])
            triggerToast(`تمت إضافة "${book.title}" إلى المفضلة`)
        }
    }

    const clearFavorites = () => {
        saveFavoriteIds([])
        triggerToast('تم إفراغ قائمة المفضلة')
    }

    const favoriteBooks = books.filter((b) => favoriteIds.includes(b.id))

    const handleHeroSearchSubmit = (e) => {
        e.preventDefault()
        setExploreSearch(heroSearch)
        setActiveSection('explore')
    }

    const handleHeroChipClick = (chip) => {
        const matchedCat =
            EXPLORE_CATEGORIES.find((cat) => cat !== 'الكل' && chip.includes(cat)) || 'الكل'
        setSelectedCategory(matchedCat)
        setActiveSection('explore')
    }

    const toggleLanguage = (lang) => {
        setSelectedLanguages((prev) =>
            prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
        )
    }

    const resetExploreFilters = () => {
        setExploreSearch('')
        setOnlyAvailable(false)
        setSelectedCategory('الكل')
        setSelectedLanguages(['العربية', 'الإنجليزية'])
        setSortBy('newest')
    }

    const filteredExploreBooks = books
        .filter((book) => {
            const q = exploreSearch.trim().toLowerCase()
            const matchesQuery =
                !q || book.title.toLowerCase().includes(q) || book.author.toLowerCase().includes(q)
            const matchesAvailable = !onlyAvailable || (book.status !== 'قائمة الانتظار' && book.copies > 0)
            const matchesCategory = selectedCategory === 'الكل' || book.category === selectedCategory
            const matchesLanguage =
                selectedLanguages.length === 0 || selectedLanguages.includes(book.language)
            return matchesQuery && matchesAvailable && matchesCategory && matchesLanguage
        })
        .sort((a, b) => {
            if (sortBy === 'title') return a.title.localeCompare(b.title, 'ar')
            return Number(b.id) - Number(a.id)
        })

    const exploreCategories = Array.from(
        new Set([...EXPLORE_CATEGORIES, ...books.map((b) => b.category).filter(Boolean)])
    )

    const handleBorrowFromModal = async (book) => {
        try {
            const data = await apiRequest('/api/my/borrowings', {
                method: 'POST',
                body: JSON.stringify({ bookId: book.id }),
            })
            if (data.book) {
                setBooks((prev) => prev.map((b) => (b.id === data.book.id ? data.book : b)))
            }
            if (data.borrow) {
                setBorrows((prev) => [data.borrow, ...prev])
            }
            setSelectedBook(null)
            triggerToast(data.message || `تم إرسال طلب استعارة "${book.title}" إلى مسؤول المكتبة`)
        } catch (err) {
            setSelectedBook(null)
            triggerToast(err.message, 'error')
        }
    }

    const handleReserveFromModal = async (book) => {
        try {
            const data = await apiRequest('/api/my/reservations', {
                method: 'POST',
                body: JSON.stringify({ bookId: book.id }),
            })
            if (data.reservation) {
                setReservations((prev) => [data.reservation, ...prev])
            }
            setSelectedBook(null)
            triggerToast(`تم حجز كتاب "${book.title}" وإضافته إلى حجوزاتك`)
        } catch (err) {
            setSelectedBook(null)
            triggerToast(err.message, 'error')
        }
    }

    const handleCancelBorrowRequest = async (id) => {
        try {
            await apiRequest(`/api/my/borrowings/${id}`, { method: 'DELETE' })
            const borrowsRes = await apiRequest('/api/my/borrowings')
            setBorrows(borrowsRes.active || [])
            setBorrowHistory(borrowsRes.history || [])
            triggerToast('تم إلغاء طلب الاستعارة')
        } catch (err) {
            triggerToast(err.message, 'error')
        }
    }

    const handleCancelReservation = async (id) => {
        try {
            await apiRequest(`/api/my/reservations/${id}`, {
                method: 'DELETE',
            })
            setReservations((prev) => prev.filter((r) => r.id !== id))
            triggerToast('تم إلغاء الحجز بنجاح')
        } catch (err) {
            triggerToast(err.message, 'error')
        }
    }

    const handleConfirmPickup = async (reservation) => {
        try {
            const data = await apiRequest(`/api/my/reservations/${reservation.id}/pickup`, {
                method: 'POST',
            })
            setReservations((prev) => prev.filter((r) => r.id !== reservation.id))
            const [borrowsRes] = await Promise.all([apiRequest('/api/my/borrowings')])
            setBorrows(borrowsRes.active || [])
            if (data.book) {
                setBooks((prev) => prev.map((b) => (b.id === data.book.id ? data.book : b)))
            }
            triggerToast(data.message || `تم إرسال طلب استلام "${reservation.title}" لمسؤول المكتبة`)
        } catch (err) {
            triggerToast(err.message, 'error')
        }
    }

    const handleToggleNotifications = async () => {
        const nextOpen = !showNotifications
        setShowNotifications(nextOpen)
        if (nextOpen && unreadCount > 0) {
            try {
                await apiRequest('/api/notifications/read-all', { method: 'PATCH' })
                setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
            } catch {
                // ignore non-critical notification sync error
            }
        }
    }

    const handleLogout = () => {
        sessionStorage.removeItem('library_user')
        window.location.href = '/'
    }

    const newArrivals = books.filter((b) => b.isNew)
    const suggestedBooks = books.filter((b) => b.isSuggested)

    return (
        <div dir="rtl" className="min-h-screen bg-[#F5F7F5] text-[#263431] flex flex-col">
            {/* Header — الشريط العلوي الموحد للقارئ */}
            <header className="sticky top-0 z-40 h-16 bg-white border-b border-[#E3E9E5] px-4 sm:px-10">
                <div className="max-w-[1200px] mx-auto h-full flex items-center justify-between gap-4">
                    {/* اليمين: اللوجو + روابط التنقل */}
                    <div className="flex items-center gap-6 lg:gap-8">
                        <button
                            type="button"
                            onClick={() => {
                                setSelectedBook(null)
                                setActiveSection('home')
                            }}
                            className="flex items-center gap-2 cursor-pointer"
                        >
                            <div className="w-9 h-9 rounded-lg bg-[#234B4A] text-white flex items-center justify-center shrink-0">
                                <BookOpen className="w-5 h-5" />
                            </div>
                            <span className="text-[16px] font-medium text-[#263431] whitespace-nowrap">
                                دار الكتب
                            </span>
                        </button>

                        <nav className="hidden md:flex items-center gap-2">
                            {READER_NAV.map((item) => {
                                const isActive = activeSection === item.id
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => {
                                            setSelectedBook(null)
                                            setActiveSection(item.id)
                                        }}
                                        className={`px-3 py-2 rounded-[10px] text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                            isActive
                                                ? 'bg-[#DCEAE5] text-[#263431]'
                                                : 'text-[#263431] hover:bg-[#F5F7F5]'
                                        }`}
                                    >
                                        {item.label}
                                    </button>
                                )
                            })}
                        </nav>
                    </div>

                    {/* اليسار: الإشعارات + الملف الشخصي */}
                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <button
                                type="button"
                                onClick={handleToggleNotifications}
                                className="relative w-11 h-11 rounded-[10px] border border-[#E3E9E5] bg-white hover:bg-[#F5F7F5] flex items-center justify-center cursor-pointer transition-colors"
                                title="الإشعارات"
                            >
                                <Bell className="w-5 h-5 text-[#263431]" />
                                {unreadCount > 0 && (
                                    <span className="absolute -top-1 -left-1 w-5 h-5 rounded-full bg-[#A33A3A] text-white text-[11px] font-medium flex items-center justify-center">
                                        {unreadCount}
                                    </span>
                                )}
                            </button>

                            {showNotifications && (
                                <div className="absolute left-0 mt-2 w-72 bg-white rounded-xl border border-[#E3E9E5] shadow-lg p-3 space-y-2 z-50">
                                    <p className="text-xs font-semibold text-[#263431] pb-2 border-b border-[#E3E9E5]">
                                        الإشعارات
                                    </p>
                                    {notifications.length === 0 ? (
                                        <p className="text-xs text-[#687773] py-2 text-center">
                                            لا توجد إشعارات جديدة
                                        </p>
                                    ) : (
                                        notifications.slice(0, 5).map((n) => (
                                            <button
                                                key={n.id}
                                                type="button"
                                                onClick={() => {
                                                    if (n.target) setActiveSection(n.target)
                                                    setShowNotifications(false)
                                                }}
                                                className="w-full text-right p-2 rounded-lg bg-[#E3F2EA]/60 hover:bg-[#E3F2EA] text-xs text-[#263431] cursor-pointer block"
                                            >
                                                {n.title}
                                            </button>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setSelectedBook(null)
                                setActiveSection('account')
                            }}
                            className="h-11 px-3 rounded-[10px] border border-[#E3E9E5] bg-white hover:bg-[#F5F7F5] flex items-center gap-2 cursor-pointer transition-colors"
                        >
                            <span className="w-7 h-7 rounded-full bg-[#DCEAE5] text-[#263431] text-xs font-medium flex items-center justify-center">
                                {initials}
                            </span>
                            <span className="text-[14px] font-medium text-[#263431] hidden sm:inline">
                                {userName}
                            </span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Mobile Nav */}
            <div className="md:hidden sticky top-[65px] z-30 bg-white/95 backdrop-blur-sm border-b border-[#E3E9E5] px-4 py-2 flex items-center gap-2 overflow-x-auto">
                {READER_NAV.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveSection(item.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                            activeSection === item.id ? 'bg-[#DCEAE5] text-[#263431]' : 'text-[#687773]'
                        }`}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {toast && (
                <div
                    className={`fixed bottom-6 left-6 z-[70] flex items-center gap-2 px-4 py-3 rounded-xl text-white text-xs font-medium shadow-xl ${
                        toast.type === 'error' ? 'bg-[#A33A3A]' : 'bg-[#234B4A]'
                    }`}
                >
                    {toast.type === 'error' ? (
                        <AlertCircle className="w-4 h-4 text-white shrink-0" />
                    ) : (
                        <CheckCircle2 className="w-4 h-4 text-[#DCEAE5] shrink-0" />
                    )}
                    <span>{toast.message}</span>
                </div>
            )}

            {hasOverdue && (
                <div className="bg-[#F9E6E4] border-b border-[#A33A3A]/30 px-4 py-2.5 text-center text-xs sm:text-sm font-medium text-[#A33A3A] flex items-center justify-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>
                        عضويتك موقوفة مؤقتاً لوجود كتاب متأخر — لا يمكنك الاستعارة أو الحجز حتى تراجع مسؤول المكتبة لتسوية الغرامة.
                    </span>
                </div>
            )}

            {/* 1. القارئ — الرئيسية */}
            {!selectedBook && activeSection === 'home' && (
                <main className="flex-1 flex flex-col gap-12 pb-16">
                    {/* Hero بصورة المكتبة و Overlay */}
                    <section className="relative w-full min-h-[348px] bg-[#234B4A] px-4 sm:px-10 overflow-hidden flex items-center">
                        <img
                            src={libraryBG}
                            alt="مكتبة"
                            className="absolute inset-0 w-full h-full object-cover opacity-35"
                        />
                        <div
                            className="absolute inset-0"
                            style={{
                                background:
                                    'linear-gradient(180deg, rgba(35, 75, 74, 0.85) 0%, rgba(35, 75, 74, 0.55) 100%)',
                            }}
                        />

                        <div className="relative z-10 max-w-[1200px] w-full mx-auto py-14 px-2 sm:px-6 flex flex-col items-start gap-6">
                            <div className="max-w-[672px] space-y-3">
                                <h1 className="text-[28px] sm:text-[32px] font-semibold text-white leading-[1.4]">
                                    مرحباً بك في دار الكتب الرقمية
                                </h1>
                                <p className="text-[15px] text-white/90 leading-relaxed">
                                    اكتشف آلاف الكتب والمخطوطات الأكاديمية واستعرها بسهولة وبضغطة زر
                                </p>
                            </div>

                            {/* Form — شريط البحث */}
                            <form
                                onSubmit={handleHeroSearchSubmit}
                                className="w-full max-w-[672px] bg-white border border-[#E3E9E5] rounded-xl p-2 shadow-[0_2px_12px_rgba(35,75,74,0.06)] flex items-center gap-2"
                            >
                                <Search className="w-5 h-5 text-[#687773] mr-2 shrink-0" />
                                <input
                                    type="text"
                                    value={heroSearch}
                                    onChange={(e) => setHeroSearch(e.target.value)}
                                    placeholder="ابحث عن كتاب، مؤلف أو موضوع..."
                                    className="flex-1 h-11 text-[15px] text-[#263431] placeholder:text-[#687773] bg-transparent focus:outline-none"
                                />
                                <button
                                    type="submit"
                                    className="h-11 px-6 rounded-[10px] bg-[#234B4A] hover:bg-[#1B3B3A] text-white text-[14px] font-medium cursor-pointer transition-colors"
                                >
                                    بحث
                                </button>
                            </form>

                            {/* Quick Tags */}
                            <div className="flex flex-wrap items-center gap-2">
                                {HERO_CATEGORIES.map((chip) => (
                                    <button
                                        key={chip}
                                        type="button"
                                        onClick={() => handleHeroChipClick(chip)}
                                        className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-[12px] font-medium text-white cursor-pointer transition-colors"
                                    >
                                        {chip}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedCategory('الكل')
                                        setActiveSection('explore')
                                    }}
                                    className="px-2 py-1 text-[12px] text-white/90 hover:text-white underline cursor-pointer"
                                >
                                    تصفح الفهرس كاملاً
                                </button>
                            </div>
                        </div>
                    </section>

                    <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 flex flex-col gap-12">
                        {/* Section - ملخص حالتك (3 بطاقات) */}
                        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* بطاقة 1: الإعارات الحالية */}
                            <button
                                type="button"
                                onClick={() => setActiveSection('borrows')}
                                className="bg-white border border-[#E3E9E5] rounded-xl p-6 shadow-[0_1px_2px_rgba(35,75,74,0.05)] flex items-center justify-between gap-4 hover:shadow-md transition-shadow text-right cursor-pointer"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-[#E3F2EA] text-[#1F6B4A] flex items-center justify-center shrink-0">
                                        <BookOpen className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-[14px] text-[#687773]">استعارات نشطة</p>
                                        <p className="text-[20px] font-semibold text-[#263431]">
                                            {borrows.length} كتب
                                        </p>
                                    </div>
                                </div>
                                <span className="px-2.5 py-0.5 rounded-lg bg-[#E3F2EA] text-[#1F6B4A] text-[12px] font-medium">
                                    حالة منتظمة
                                </span>
                            </button>

                            {/* بطاقة 2: الكتب المتاحة بالمكتبة */}
                            <button
                                type="button"
                                onClick={() => setActiveSection('explore')}
                                className="bg-white border border-[#E3E9E5] rounded-xl p-6 shadow-[0_1px_2px_rgba(35,75,74,0.05)] flex items-center justify-between gap-4 hover:shadow-md transition-shadow text-right cursor-pointer"
                            >
                                <div className="flex items-center gap-4 min-w-0">
                                    <div className="w-12 h-12 rounded-xl bg-[#E3F2EA] text-[#1F6B4A] flex items-center justify-center shrink-0">
                                        <CheckCircle2 className="w-6 h-6" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[14px] text-[#687773]">الكتب المتاحة بالمكتبة</p>
                                        <p className="text-[20px] font-semibold text-[#263431] truncate">
                                            {books.filter((b) => b.status !== 'قائمة الانتظار' && b.copies > 0).length} كتاب
                                        </p>
                                    </div>
                                </div>
                                <ArrowLeft className="w-5 h-5 text-[#356B64] shrink-0" />
                            </button>

                            {/* بطاقة 3: الحجوزات */}
                            <button
                                type="button"
                                onClick={() => setActiveSection('reservations')}
                                className="bg-white border border-[#E3E9E5] rounded-xl p-6 shadow-[0_1px_2px_rgba(35,75,74,0.05)] flex items-center justify-between gap-4 hover:shadow-md transition-shadow text-right cursor-pointer"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-[#DCEAE5] text-[#234B4A] flex items-center justify-center shrink-0">
                                        <Bookmark className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-[14px] text-[#687773]">الحجوزات الحالية</p>
                                        <p className="text-[20px] font-semibold text-[#263431]">
                                            {reservations.length} حجوزات
                                        </p>
                                    </div>
                                </div>
                                <ArrowLeft className="w-5 h-5 text-[#356B64] shrink-0" />
                            </button>
                        </section>

                        {/* Section - وصل حديثاً */}
                        <section className="space-y-4">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-[20px] font-semibold text-[#263431]">وصل حديثاً</h2>
                                    <p className="text-[14px] text-[#263431]">
                                        أحدث الكتب والمخطوطات المضافة إلى فهرس المكتبة
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setActiveSection('explore')}
                                    className="flex items-center gap-1 text-[14px] font-medium text-[#356B64] hover:text-[#234B4A] cursor-pointer"
                                >
                                    <span>عرض الكل</span>
                                    <ArrowLeft className="w-4 h-4" />
                                </button>
                            </div>

                            {newArrivals.length === 0 ? (
                                <div className="bg-white border border-[#E3E9E5] rounded-xl p-8 text-center text-sm text-[#687773]">
                                    لا توجد كتب مضافة حالياً.
                                </div>
                            ) : (
                                <div className="flex gap-6 overflow-x-auto pb-2 snap-x snap-mandatory">
                                    {newArrivals.map((book) => {
                                        const isFav = favoriteIds.includes(book.id)
                                        return (
                                            <div
                                                key={book.id}
                                                role="button"
                                                tabIndex={0}
                                                onClick={() => setSelectedBook(book)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault()
                                                        setSelectedBook(book)
                                                    }
                                                }}
                                                className="w-[208px] shrink-0 snap-start bg-white border border-[#E3E9E5] rounded-xl p-3 shadow-[0_1px_2px_rgba(35,75,74,0.05)] hover:shadow-md transition-all flex flex-col gap-3 text-right cursor-pointer"
                                            >
                                                <div className="relative w-full h-[273px] rounded-lg overflow-hidden">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            toggleFavorite(book)
                                                        }}
                                                        title={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                                                        className="absolute top-2.5 left-2.5 z-10 w-9 h-9 rounded-full bg-white/95 border border-[#E3E9E5] shadow-sm flex items-center justify-center cursor-pointer hover:scale-105 transition"
                                                    >
                                                        <Heart
                                                            className={`w-[18px] h-[18px] ${
                                                                isFav
                                                                    ? 'fill-[#A33A3A] text-[#A33A3A]'
                                                                    : 'text-[#263431]'
                                                            }`}
                                                        />
                                                    </button>
                                                    {book.coverImage ? (
                                                        <img
                                                            src={book.coverImage}
                                                            alt={book.title}
                                                            className="w-full h-full object-cover border border-[#E3E9E5]"
                                                        />
                                                    ) : (
                                                        <div
                                                            className={`w-full h-full ${book.coverBg} text-white p-4 flex flex-col justify-between`}
                                                        >
                                                            <span className="text-[10px] bg-white/15 px-2 py-0.5 rounded self-start">
                                                                {book.category}
                                                            </span>
                                                            <span className="text-sm font-bold text-center leading-relaxed">
                                                                {book.title}
                                                            </span>
                                                            <span className="text-[11px] text-white/75 text-center border-t border-white/15 pt-2">
                                                                {book.author}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="space-y-1">
                                                    <BookStatusBadge status={book.status} />
                                                    <h3 className="text-[14px] font-medium text-[#263431] line-clamp-2 pt-0.5">
                                                        {book.title}
                                                    </h3>
                                                    <p className="text-[13px] text-[#687773]">{book.author}</p>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </section>

                        {/* Section - مقترح لك */}
                        <section className="bg-[#DCEAE5] rounded-2xl p-6 sm:p-8 space-y-4">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-[20px] font-semibold text-[#263431]">
                                        مقترح لك بناءً على قراءاتك
                                    </h2>
                                    <p className="text-[14px] text-[#263431]">
                                        مختارات أكاديمية تناسب اهتماماتك البحثية
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setActiveSection('explore')}
                                    className="flex items-center gap-1 text-[14px] font-medium text-[#234B4A] hover:underline cursor-pointer"
                                >
                                    <span>استكشف المزيد</span>
                                    <ArrowLeft className="w-4 h-4" />
                                </button>
                            </div>

                            {suggestedBooks.length === 0 ? (
                                <div className="bg-white/80 border border-[#E3E9E5] rounded-xl p-6 text-center text-sm text-[#687773]">
                                    ستظهر الكتب المقترحة هنا بمجرد إضافة كتب إلى المكتبة.
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                {suggestedBooks.map((book) => (
                                    <button
                                        key={book.id}
                                        type="button"
                                        onClick={() => setSelectedBook(book)}
                                        className="bg-white border border-[#E3E9E5] rounded-xl p-4 shadow-[0_1px_2px_rgba(35,75,74,0.05)] hover:shadow-md transition-all flex items-center justify-between gap-4 text-right cursor-pointer"
                                    >
                                        <div className="space-y-1 min-w-0">
                                            <h3 className="text-[14px] font-medium text-[#263431] line-clamp-2">
                                                {book.title}
                                            </h3>
                                            <p className="text-[13px] text-[#687773] truncate">{book.author}</p>
                                        </div>
                                        {book.coverImage ? (
                                            <img
                                                src={book.coverImage}
                                                alt={book.title}
                                                className="w-16 h-24 rounded-lg object-cover border border-[#E3E9E5] shrink-0"
                                            />
                                        ) : (
                                            <div
                                                className={`w-16 h-24 rounded-lg ${book.coverBg} border border-[#E3E9E5] text-white p-1.5 flex items-center justify-center text-[9px] font-bold text-center leading-tight shrink-0`}
                                            >
                                                {book.title}
                                            </div>
                                        )}
                                    </button>
                                ))}
                                </div>
                            )}
                        </section>
                    </div>
                </main>
            )}

            {/* 2. القارئ — استكشاف الكتب */}
            {!selectedBook && activeSection === 'explore' && (
                <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
                    {/* شريط البحث والترتيب */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                        <div className="relative flex-1">
                            <Search className="w-5 h-5 text-[#687773] absolute right-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={exploreSearch}
                                onChange={(e) => setExploreSearch(e.target.value)}
                                placeholder="ابحث بعنوان الكتاب أو اسم المؤلف..."
                                className="w-full h-11 pr-10 pl-4 bg-white border border-[#E3E9E5] rounded-[10px] text-[14px] text-[#263431] placeholder:text-[#687773] focus:outline-none focus:border-[#234B4A]"
                            />
                        </div>

                        <div className="flex items-center gap-3">
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="h-11 px-3 bg-white border border-[#E3E9E5] rounded-[10px] text-[14px] text-[#263431] focus:outline-none cursor-pointer"
                            >
                                <option value="newest">الأحدث</option>
                                <option value="title">أبجدياً</option>
                            </select>
                            <button
                                type="button"
                                onClick={resetExploreFilters}
                                className="h-11 px-3 bg-white border border-[#E3E9E5] rounded-[10px] text-[12px] font-medium text-[#263431] hover:bg-[#F5F7F5] cursor-pointer whitespace-nowrap"
                            >
                                إعادة ضبط
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-6 items-start">
                        {/* Aside - فلاتر البحث */}
                        <aside className="bg-white border border-[#E3E9E5] rounded-xl p-6 shadow-[0_1px_2px_rgba(35,75,74,0.05)] space-y-6">
                            <div className="flex items-center justify-between pb-3 border-b border-[#E3E9E5]">
                                <h2 className="text-[16px] font-medium text-[#263431]">فلاتر البحث</h2>
                                <button
                                    type="button"
                                    onClick={resetExploreFilters}
                                    className="text-[12px] font-medium text-[#356B64] hover:underline cursor-pointer"
                                >
                                    مسح الكل
                                </button>
                            </div>

                            <label className="flex items-center justify-between cursor-pointer">
                                <span className="text-[14px] font-medium text-[#263431]">المتاح فقط</span>
                                <input
                                    type="checkbox"
                                    checked={onlyAvailable}
                                    onChange={(e) => setOnlyAvailable(e.target.checked)}
                                    className="w-5 h-5 rounded accent-[#234B4A] cursor-pointer"
                                />
                            </label>

                            <div className="space-y-2">
                                <h3 className="text-[14px] font-medium text-[#263431]">التصنيف</h3>
                                <div className="flex flex-wrap gap-2">
                                    {exploreCategories.map((cat) => (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() => setSelectedCategory(cat)}
                                            className={`px-3 py-1 rounded-lg text-[12px] font-medium cursor-pointer transition-colors ${
                                                selectedCategory === cat
                                                    ? 'bg-[#DCEAE5] text-[#263431]'
                                                    : 'bg-white border border-[#E3E9E5] text-[#263431] hover:bg-[#F5F7F5]'
                                            }`}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h3 className="text-[14px] font-medium text-[#263431]">اللغة</h3>
                                <div className="space-y-1">
                                    {['العربية', 'الإنجليزية'].map((lang) => (
                                        <label
                                            key={lang}
                                            className="flex items-center justify-between py-1.5 cursor-pointer"
                                        >
                                            <span className="text-[14px] text-[#263431]">{lang}</span>
                                            <input
                                                type="checkbox"
                                                checked={selectedLanguages.includes(lang)}
                                                onChange={() => toggleLanguage(lang)}
                                                className="w-4 h-4 rounded accent-[#234B4A] cursor-pointer"
                                            />
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </aside>

                        {/* Section - نتائج الكتب */}
                        <section className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
                            {filteredExploreBooks.map((book) => {
                                const isFav = favoriteIds.includes(book.id)
                                return (
                                    <div
                                        key={book.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => setSelectedBook(book)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                                e.preventDefault()
                                                setSelectedBook(book)
                                            }
                                        }}
                                        className="bg-white border border-[#E3E9E5] rounded-xl p-3 shadow-[0_1px_2px_rgba(35,75,74,0.05)] hover:shadow-md transition-all flex flex-col gap-3 text-right cursor-pointer"
                                    >
                                        <div className="relative w-full h-[199px] rounded-lg overflow-hidden">
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    toggleFavorite(book)
                                                }}
                                                title={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                                                className="absolute top-2 left-2 z-10 w-8 h-8 rounded-full bg-white/95 border border-[#E3E9E5] shadow-sm flex items-center justify-center cursor-pointer hover:scale-105 transition"
                                            >
                                                <Heart
                                                    className={`w-4 h-4 ${
                                                        isFav
                                                            ? 'fill-[#A33A3A] text-[#A33A3A]'
                                                            : 'text-[#263431]'
                                                    }`}
                                                />
                                            </button>
                                            {book.coverImage ? (
                                                <img
                                                    src={book.coverImage}
                                                    alt={book.title}
                                                    className="w-full h-full object-cover border border-[#E3E9E5]"
                                                />
                                            ) : (
                                                <div
                                                    className={`w-full h-full ${book.coverBg} text-white p-3 flex flex-col justify-between`}
                                                >
                                                    <span className="text-[9px] bg-white/15 px-1.5 py-0.5 rounded self-start">
                                                        {book.category}
                                                    </span>
                                                    <span className="text-xs font-bold text-center leading-snug">
                                                        {book.title}
                                                    </span>
                                                    <span className="text-[10px] text-white/75 text-center border-t border-white/15 pt-1">
                                                        {book.author}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="space-y-1">
                                            <BookStatusBadge status={book.status} />
                                            <h3 className="text-[14px] font-medium text-[#263431] line-clamp-1 pt-0.5">
                                                {book.title}
                                            </h3>
                                            <p className="text-[12px] text-[#687773] truncate">{book.author}</p>
                                        </div>
                                    </div>
                                )
                            })}
                            {filteredExploreBooks.length === 0 && (
                                <div className="col-span-full bg-white border border-[#E3E9E5] rounded-xl p-10 text-center text-sm text-[#687773]">
                                    لا توجد كتب مطابقة للفلاتر المختارة.
                                </div>
                            )}
                        </section>
                    </div>
                </main>
            )}

            {/* 3. القارئ — استعاراتي */}
            {!selectedBook && activeSection === 'borrows' && (
                <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-[28px] font-semibold text-[#263431]">استعاراتي</h1>
                            <p className="text-[14px] text-[#263431]">
                                متابعة الكتب المستعارة حالياً ومواعيد الاستحقاق وسجل الاستعارات السابقة
                            </p>
                        </div>

                        <div className="bg-white border border-[#E3E9E5] rounded-[10px] p-1 flex items-center gap-1 w-fit">
                            <button
                                type="button"
                                onClick={() => setBorrowsTab('current')}
                                className={`px-4 py-2 rounded-lg text-[14px] font-medium cursor-pointer transition-colors ${
                                    borrowsTab === 'current'
                                        ? 'bg-[#DCEAE5] text-[#263431]'
                                        : 'text-[#687773] hover:text-[#263431]'
                                }`}
                            >
                                الحالية ({borrows.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setBorrowsTab('history')}
                                className={`px-4 py-2 rounded-lg text-[14px] font-medium cursor-pointer transition-colors ${
                                    borrowsTab === 'history'
                                        ? 'bg-[#DCEAE5] text-[#263431]'
                                        : 'text-[#687773] hover:text-[#263431]'
                                }`}
                            >
                                السجل السابق
                            </button>
                        </div>
                    </div>

                    {borrowsTab === 'current' ? (
                        <section className="space-y-4">
                            {borrows.map((item) => {
                                const isLate = item.status === 'متأخر'
                                const isWarning = item.status === 'قريب الاستحقاق'
                                const isPending = item.status === 'قيد المراجعة'
                                return (
                                    <article
                                        key={item.id}
                                        className={`bg-white rounded-xl p-6 shadow-[0_1px_2px_rgba(35,75,74,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-6 border ${
                                            isLate ? 'border-[#A33A3A]/30' : 'border-[#E3E9E5]'
                                        }`}
                                    >
                                        <div className="flex items-start gap-4">
                                            {item.coverImage ? (
                                                <img
                                                    src={item.coverImage}
                                                    alt={item.title}
                                                    className="w-16 h-24 rounded-lg object-cover border border-[#E3E9E5] shrink-0"
                                                />
                                            ) : (
                                                <div
                                                    className={`w-16 h-24 rounded-lg ${item.coverBg} border border-[#E3E9E5] text-white p-1.5 flex items-center justify-center text-[9px] font-bold text-center leading-tight shrink-0`}
                                                >
                                                    {item.title}
                                                </div>
                                            )}
                                            <div className="space-y-2">
                                                {isLate && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F9E6E4] text-[#A33A3A] text-[12px] font-medium">
                                                        <AlertCircle className="w-3.5 h-3.5" />
                                                        {item.statusLabel}
                                                    </span>
                                                )}
                                                {isWarning && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FBF1DC] text-[#8A5A12] text-[12px] font-medium">
                                                        <AlertTriangle className="w-3.5 h-3.5" />
                                                        {item.statusLabel}
                                                    </span>
                                                )}
                                                {isPending && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#DCEAE5] text-[#234B4A] text-[12px] font-medium">
                                                        <Clock className="w-3.5 h-3.5" />
                                                        {item.statusLabel}
                                                    </span>
                                                )}
                                                {!isLate && !isWarning && !isPending && (
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-[#E3F2EA] text-[#1F6B4A] text-[12px] font-medium">
                                                        {item.statusLabel}
                                                    </span>
                                                )}

                                                <h2 className="text-[16px] font-medium text-[#263431]">
                                                    {item.title}
                                                </h2>
                                                <p className="text-[14px] text-[#687773]">{item.dueText}</p>

                                                {!isLate && !isPending && (
                                                    <div className="w-64 space-y-1 pt-1">
                                                        <div
                                                            className={`flex items-center justify-between text-[12px] ${
                                                                isWarning ? 'text-[#8A5A12]' : 'text-[#263431]'
                                                            }`}
                                                        >
                                                            <span>{item.progressLabel}</span>
                                                            <span>{item.remainingLabel}</span>
                                                        </div>
                                                        <div className="w-full h-2 rounded-full bg-[#F5F7F5] overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full ${
                                                                    isWarning ? 'bg-[#8A5A12]' : 'bg-[#234B4A]'
                                                                }`}
                                                                style={{ width: `${item.progress}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            {isPending ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleCancelBorrowRequest(item.id)}
                                                    className="h-11 px-4 rounded-[10px] bg-white border border-[#E3E9E5] hover:bg-[#F9E6E4] text-[#A33A3A] text-[14px] font-medium cursor-pointer"
                                                >
                                                    إلغاء الطلب
                                                </button>
                                            ) : isLate ? (
                                                <span className="px-3 py-2 rounded-lg bg-[#F9E6E4] text-[#A33A3A] text-[12px] font-medium">
                                                    راجع مسؤول المكتبة لتسوية الغرامة
                                                </span>
                                            ) : (
                                                <span className="px-3 py-2 rounded-lg bg-[#F5F7F5] text-[#687773] text-[12px] font-medium">
                                                    للتجديد يرجى مراجعة المكتبة
                                                </span>
                                            )}
                                        </div>
                                    </article>
                                )
                            })}
                            {borrows.length === 0 && (
                                <div className="bg-white border border-[#E3E9E5] rounded-xl p-10 text-center text-sm text-[#687773]">
                                    لا توجد استعارات أو طلبات حالية.
                                </div>
                            )}
                        </section>
                    ) : (
                        <section className="space-y-4">
                            {borrowHistory.map((item) => (
                                <article
                                    key={item.id}
                                    className="bg-white border border-[#E3E9E5] rounded-xl p-5 flex items-center justify-between gap-4"
                                >
                                    <div className="flex items-center gap-4">
                                        {item.coverImage ? (
                                            <img
                                                src={item.coverImage}
                                                alt={item.title}
                                                className="w-14 h-20 rounded-lg object-cover border border-[#E3E9E5] shrink-0"
                                            />
                                        ) : (
                                            <div
                                                className={`w-14 h-20 rounded-lg ${item.coverBg} text-white p-1.5 flex items-center justify-center text-[9px] font-bold text-center shrink-0`}
                                            >
                                                {item.title}
                                            </div>
                                        )}
                                        <div>
                                            <h3 className="text-[16px] font-medium text-[#263431]">
                                                {item.title}
                                            </h3>
                                            <p className="text-[13px] text-[#687773]">{item.author}</p>
                                            <p
                                                className={`text-[12px] mt-1 ${
                                                    item.status === 'مرفوض' || item.status === 'ملغي'
                                                        ? 'text-[#A33A3A]'
                                                        : 'text-[#1F6B4A]'
                                                }`}
                                            >
                                                {item.returnedDate}
                                            </p>
                                        </div>
                                    </div>
                                    <span
                                        className={`px-3 py-1 rounded-lg text-xs font-medium ${
                                            item.status === 'مرفوض' || item.status === 'ملغي'
                                                ? 'bg-[#F9E6E4] text-[#A33A3A]'
                                                : 'bg-[#E3F2EA] text-[#1F6B4A]'
                                        }`}
                                    >
                                        {item.status === 'مرفوض'
                                            ? 'مرفوض'
                                            : item.status === 'ملغي'
                                                ? 'ملغي'
                                                : 'مكتملة'}
                                    </span>
                                </article>
                            ))}
                        </section>
                    )}
                </main>
            )}

            {/* 4. القارئ — حجوزاتي */}
            {!selectedBook && activeSection === 'reservations' && (
                <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-[28px] font-semibold text-[#263431]">حجوزاتي</h1>
                            <p className="text-[14px] text-[#263431]">
                                متابعة طلبات حجز الكتب وحالة توفرها للاستلام من المكتبة
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setActiveSection('explore')}
                            className="h-11 px-4 rounded-[10px] bg-[#234B4A] hover:bg-[#1B3B3A] text-white text-[14px] font-medium flex items-center gap-2 w-fit cursor-pointer"
                        >
                            <span>استكشاف الكتب</span>
                            <ArrowLeft className="w-4 h-4" />
                        </button>
                    </div>

                    <section className="space-y-4">
                        {reservations.map((res) => {
                            const bookObj = books.find((b) => b.id === res.bookId) || books[0]
                            return (
                                <article
                                    key={res.id}
                                    className="bg-white border border-[#E3E9E5] rounded-xl p-6 shadow-[0_1px_2px_rgba(35,75,74,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-6"
                                >
                                    <div className="flex items-start gap-4">
                                        {res.coverImage ? (
                                            <img
                                                src={res.coverImage}
                                                alt={res.title}
                                                className="w-16 h-24 rounded-lg object-cover border border-[#E3E9E5] shrink-0"
                                            />
                                        ) : (
                                            <div
                                                className={`w-16 h-24 rounded-lg ${res.coverBg} border border-[#E3E9E5] text-white p-1.5 flex items-center justify-center text-[9px] font-bold text-center leading-tight shrink-0`}
                                            >
                                                {res.title}
                                            </div>
                                        )}
                                        <div className="space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                {res.status === 'ready' && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#E3F2EA] text-[#1F6B4A] text-[12px] font-medium">
                                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                                        {res.statusLabel}
                                                    </span>
                                                )}
                                                {res.status === 'waiting' && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FBF1DC] text-[#8A5A12] text-[12px] font-medium">
                                                        <Clock className="w-3.5 h-3.5" />
                                                        {res.statusLabel}
                                                    </span>
                                                )}
                                                {res.status === 'expired' && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F9E6E4] text-[#A33A3A] text-[12px] font-medium">
                                                        <AlertCircle className="w-3.5 h-3.5" />
                                                        {res.statusLabel}
                                                    </span>
                                                )}
                                                <span className="text-[12px] text-[#687773]">{res.reservedAt}</span>
                                            </div>

                                            <h2 className="text-[16px] font-medium text-[#263431]">
                                                {res.title}
                                            </h2>
                                            <p className="text-[14px] text-[#687773]">{res.note}</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0">
                                        {res.status === 'ready' ? (
                                            <button
                                                type="button"
                                                onClick={() => handleConfirmPickup(res)}
                                                className="h-11 px-4 rounded-[10px] bg-[#234B4A] hover:bg-[#1B3B3A] text-white text-[14px] font-medium flex items-center gap-1.5 cursor-pointer"
                                            >
                                                <CheckCircle2 className="w-4 h-4" />
                                                <span>استلام</span>
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setSelectedBook(bookObj)}
                                                className="h-11 px-4 rounded-[10px] bg-white border border-[#E3E9E5] hover:bg-[#F5F7F5] text-[#263431] text-[14px] font-medium flex items-center gap-1.5 cursor-pointer"
                                            >
                                                <BookOpen className="w-4 h-4" />
                                                <span>عرض</span>
                                            </button>
                                        )}

                                        {res.status !== 'expired' && (
                                            <button
                                                type="button"
                                                onClick={() => handleCancelReservation(res.id)}
                                                className="h-11 px-4 rounded-[10px] bg-white border border-[#E3E9E5] hover:bg-[#F9E6E4] text-[#A33A3A] text-[14px] font-medium cursor-pointer"
                                            >
                                                إلغاء الحجز
                                            </button>
                                        )}
                                    </div>
                                </article>
                            )
                        })}
                        {reservations.length === 0 && (
                            <div className="bg-white border border-[#E3E9E5] rounded-xl p-10 text-center text-sm text-[#687773]">
                                لا توجد حجوزات حالية.
                            </div>
                        )}
                    </section>
                </main>
            )}

            {/* 5. القارئ — المفضلة */}
            {!selectedBook && activeSection === 'favorites' && (
                <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 pb-24 flex flex-col gap-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-[28px] leading-[42px] font-semibold text-[#263431]">
                                المفضلة
                            </h1>
                            <p className="text-[14px] leading-[24px] text-[#263431]">
                                الكتب المحفوظة في قائمة القراءة الخاصة بك ({favoriteBooks.length} كتب)
                            </p>
                        </div>

                        {favoriteBooks.length > 0 && (
                            <button
                                type="button"
                                onClick={clearFavorites}
                                className="h-11 px-4 rounded-[10px] bg-white border border-[#E3E9E5] hover:bg-[#F5F7F5] text-[12px] font-medium text-[#263431] self-start sm:self-auto cursor-pointer transition-colors"
                            >
                                إفراغ المفضلة
                            </button>
                        )}
                    </div>

                    {favoriteBooks.length === 0 ? (
                        <div className="bg-white border border-[#E3E9E5] rounded-xl p-12 text-center space-y-4">
                            <div className="w-14 h-14 rounded-full bg-[#F9E6E4] text-[#A33A3A] flex items-center justify-center mx-auto">
                                <Heart className="w-7 h-7" />
                            </div>
                            <div className="space-y-1">
                                <p className="text-base font-semibold text-[#263431]">
                                    قائمة المفضلة فارغة حالياً
                                </p>
                                <p className="text-sm text-[#687773]">
                                    اضغط على أيقونة القلب في أي كتاب لحفظه هنا والرجوع إليه لاحقاً.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveSection('explore')}
                                className="px-5 py-2.5 rounded-[10px] bg-[#234B4A] hover:bg-[#1B3B3A] text-white text-sm font-medium cursor-pointer transition-colors"
                            >
                                استكشاف الكتب
                            </button>
                        </div>
                    ) : (
                        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {favoriteBooks.map((book) => (
                                <article
                                    key={book.id}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => setSelectedBook(book)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault()
                                            setSelectedBook(book)
                                        }
                                    }}
                                    className="bg-white border border-[#E3E9E5] rounded-xl p-4 shadow-[0_1px_2px_rgba(35,75,74,0.05)] hover:shadow-md transition-all flex flex-col gap-4 text-right cursor-pointer"
                                >
                                    <div className="relative w-full aspect-[2/3] bg-[#F5F7F5] rounded-lg overflow-hidden">
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                toggleFavorite(book)
                                            }}
                                            title={`إزالة ${book.title} من المفضلة`}
                                            className="absolute top-3 left-3 z-10 w-11 h-11 rounded-full bg-white border border-[#E3E9E5] shadow-[0_1px_2px_rgba(35,75,74,0.05)] flex items-center justify-center cursor-pointer hover:bg-[#F9E6E4] transition-colors"
                                        >
                                            <Heart className="w-[22px] h-[22px] fill-[#A33A3A] text-[#A33A3A]" />
                                        </button>

                                        {book.coverImage ? (
                                            <img
                                                src={book.coverImage}
                                                alt={book.title}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div
                                                className={`w-full h-full ${book.coverBg} text-white p-6 flex flex-col justify-between`}
                                            >
                                                <span className="text-xs bg-white/15 px-2.5 py-1 rounded self-start">
                                                    {book.category}
                                                </span>
                                                <span className="text-lg font-bold text-center leading-relaxed">
                                                    {book.title}
                                                </span>
                                                <span className="text-xs text-white/75 text-center border-t border-white/15 pt-2">
                                                    {book.author}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        <h2 className="text-[16px] leading-[26px] font-medium text-[#263431] truncate">
                                            {book.title}
                                        </h2>
                                        <p className="text-[14px] leading-[24px] text-[#687773] truncate">
                                            {book.author}
                                        </p>
                                    </div>
                                </article>
                            ))}
                        </section>
                    )}
                </main>
            )}

            {/* 6. القارئ — حسابي (يفتح من زر الملف الشخصي بالأعلى) */}
            {!selectedBook && activeSection === 'account' && (
                <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8">
                    <div className="max-w-xl mx-auto bg-white border border-[#E3E9E5] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
                        <div className="flex items-center gap-4 pb-4 border-b border-[#E3E9E5]">
                            <div className="w-14 h-14 rounded-full bg-[#DCEAE5] text-[#234B4A] text-lg font-bold flex items-center justify-center">
                                {initials}
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-[#263431]">{userName}</h1>
                                <p className="text-sm text-[#687773]">قارئ / باحث مسجل في دار الكتب</p>
                            </div>
                        </div>

                        <div className="space-y-3 text-sm">
                            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F5F7F5]">
                                <span className="text-[#687773] flex items-center gap-2">
                                    <User className="w-4 h-4 text-[#234B4A]" />
                                    الاسم
                                </span>
                                <span className="font-medium text-[#263431]">{userName}</span>
                            </div>
                            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F5F7F5]">
                                <span className="text-[#687773]">البريد الإلكتروني</span>
                                <span dir="ltr" className="font-mono text-[#263431]">
                                    {user.email || '—'}
                                </span>
                            </div>
                            <div className="flex items-center justify-between p-3 rounded-xl bg-[#F5F7F5]">
                                <span className="text-[#687773]">الكتب المستعارة حالياً</span>
                                <span className="font-semibold text-[#234B4A]">{borrows.length} كتب</span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="w-full h-11 rounded-[10px] bg-[#F9E6E4] hover:bg-[#f4d7d4] text-[#A33A3A] text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                            <LogOut className="w-4 h-4" />
                            <span>تسجيل الخروج</span>
                        </button>
                    </div>
                </main>
            )}

            {/* صفحة تفاصيل الكتاب عند الضغط على أي كتاب */}
            {selectedBook && (
                <BookDetailModal
                    book={selectedBook}
                    hasOverdue={hasOverdue}
                    isFavorite={favoriteIds.includes(selectedBook.id)}
                    onToggleFavorite={toggleFavorite}
                    onClose={() => setSelectedBook(null)}
                    onBorrow={handleBorrowFromModal}
                    onReserve={handleReserveFromModal}
                    onShare={() => triggerToast('تم نسخ رابط الكتاب')}
                />
            )}
        </div>
    )
}

function BookStatusBadge({ status }) {
    if (status === 'نسخ محدودة') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FBF1DC] text-[#8A5A12] text-[12px] font-medium">
                {status}
            </span>
        )
    }
    if (status === 'قائمة الانتظار') {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#DCEAE5] text-[#234B4A] text-[12px] font-medium">
                {status}
            </span>
        )
    }
    return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#E3F2EA] text-[#1F6B4A] text-[12px] font-medium">
            {status}
        </span>
    )
}
