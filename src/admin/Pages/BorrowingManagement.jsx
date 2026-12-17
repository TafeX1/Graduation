import { useEffect, useState } from 'react'
import { AlertTriangle, CalendarPlus, Check, CheckCircle2, ChevronDown, Info, Plus, RotateCcw, Search, X } from 'lucide-react'
import { apiRequest } from '../../utils/api'

const ITEMS_BATCH = 20

function getTodayISO() {
    return new Date().toISOString().slice(0, 10)
}

function getDueDateISO(days = 14) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
}

export default function BorrowingManagement() {
    const [activeTab, setActiveTab] = useState('pending')
    const [search, setSearch] = useState('')
    const [pendingRequests, setPendingRequests] = useState([])
    const [activeLoans, setActiveLoans] = useState([])
    const [history, setHistory] = useState([])
    const [usersOptions, setUsersOptions] = useState([])
    const [booksOptions, setBooksOptions] = useState([])
    const [actionError, setActionError] = useState('')

    const [activeLimit, setActiveLimit] = useState(ITEMS_BATCH)
    const [historyLimit, setHistoryLimit] = useState(ITEMS_BATCH)

    const [borrowModalOpen, setBorrowModalOpen] = useState(false)
    const [borrowForm, setBorrowForm] = useState(() => ({
        userId: '',
        bookId: '',
        borrowDate: getTodayISO(),
        dueDate: getDueDateISO(14),
    }))

    const [returnModalOpen, setReturnModalOpen] = useState(false)
    const [selectedLoanId, setSelectedLoanId] = useState(null)
    const [returnDate, setReturnDate] = useState(() => getTodayISO())

    const loadBorrowingsData = async () => {
        try {
            const data = await apiRequest('/api/admin/borrowings')
            if (data.pendingRequests) setPendingRequests(data.pendingRequests)
            if (data.activeLoans) {
                setActiveLoans(data.activeLoans)
                if (data.activeLoans[0]) setSelectedLoanId(data.activeLoans[0].id)
            }
            if (data.history) setHistory(data.history)
            if (data.usersOptions) setUsersOptions(data.usersOptions)
            if (data.booksOptions) setBooksOptions(data.booksOptions)
        } catch {
            // ignore
        }
    }

    useEffect(() => {
        let active = true
        async function loadInitialBorrowings() {
            try {
                const data = await apiRequest('/api/admin/borrowings')
                if (!active) return
                if (data.pendingRequests) setPendingRequests(data.pendingRequests)
                if (data.activeLoans) {
                    setActiveLoans(data.activeLoans)
                    if (data.activeLoans[0]) setSelectedLoanId(data.activeLoans[0].id)
                }
                if (data.history) setHistory(data.history)
                if (data.usersOptions) setUsersOptions(data.usersOptions)
                if (data.booksOptions) setBooksOptions(data.booksOptions)
            } catch {
                // ignore
            }
        }
        loadInitialBorrowings()
        return () => {
            active = false
        }
    }, [])

    const q = search.trim().toLowerCase()
    const filteredPending = pendingRequests.filter(
        (r) => !q || r.user.toLowerCase().includes(q) || r.book.toLowerCase().includes(q)
    )
    const filteredActive = activeLoans.filter(
        (l) => !q || l.user.toLowerCase().includes(q) || l.book.toLowerCase().includes(q)
    )
    const filteredHistory = history.filter(
        (h) => !q || h.user.toLowerCase().includes(q) || h.book.toLowerCase().includes(q)
    )

    const visibleActive = filteredActive.slice(0, activeLimit)
    const visibleHistory = filteredHistory.slice(0, historyLimit)

    const selectedLoan =
        activeLoans.find((l) => l.id === Number(selectedLoanId)) || activeLoans[0] || null

    const handleOpenReturnFor = (loan) => {
        setActionError('')
        setSelectedLoanId(loan.id)
        setReturnModalOpen(true)
    }

    const handleBorrowSubmit = async (e) => {
        e.preventDefault()
        if (!borrowForm.userId || !borrowForm.bookId) return
        try {
            setActionError('')
            await apiRequest('/api/admin/borrowings', {
                method: 'POST',
                body: JSON.stringify({
                    userId: Number(borrowForm.userId),
                    bookId: Number(borrowForm.bookId),
                    borrowDate: borrowForm.borrowDate,
                    dueDate: borrowForm.dueDate,
                }),
            })
            await loadBorrowingsData()
            setBorrowModalOpen(false)
            setBorrowForm({
                userId: '',
                bookId: '',
                borrowDate: getTodayISO(),
                dueDate: getDueDateISO(14),
            })
        } catch (err) {
            setActionError(err.message)
        }
    }

    const handleApproveRequest = async (id) => {
        try {
            setActionError('')
            await apiRequest(`/api/admin/borrowings/${id}/approve`, { method: 'PATCH' })
            await loadBorrowingsData()
        } catch (err) {
            setActionError(err.message)
        }
    }

    const handleRejectRequest = async (id) => {
        try {
            setActionError('')
            await apiRequest(`/api/admin/borrowings/${id}/reject`, { method: 'PATCH' })
            await loadBorrowingsData()
        } catch (err) {
            setActionError(err.message)
        }
    }

    const handleAdminRenew = async (id) => {
        try {
            setActionError('')
            await apiRequest(`/api/admin/borrowings/${id}/renew`, { method: 'PATCH' })
            await loadBorrowingsData()
        } catch (err) {
            setActionError(err.message)
        }
    }

    const handleReturnSubmit = async (e) => {
        e.preventDefault()
        if (!selectedLoan) return
        try {
            setActionError('')
            await apiRequest(`/api/admin/borrowings/${selectedLoan.id}/return`, {
                method: 'PATCH',
                body: JSON.stringify({ returnDate }),
            })
            await loadBorrowingsData()
            setReturnModalOpen(false)
        } catch (err) {
            setActionError(err.message)
        }
    }

    return (
        <div className="p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            {/* Top Title & Action Buttons */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-[#234B4A] tracking-tight">
                        إدارة الإعارة والإرجاع
                    </h2>
                    <p className="text-sm text-[#687773] mt-1">
                        متابعة عمليات إعارة الكتب وإرجاعها وتنظيم مواعيد الاستحقاق
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        disabled={activeLoans.length === 0}
                        onClick={() => {
                            setActionError('')
                            if (activeLoans[0]) setSelectedLoanId(activeLoans[0].id)
                            setReturnModalOpen(true)
                        }}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#356B64] text-[#356B64] hover:bg-[#356B64]/5 font-semibold text-sm transition-all shadow-sm cursor-pointer disabled:opacity-50"
                    >
                        <RotateCcw className="w-4 h-4 shrink-0" />
                        <span>تسجيل إرجاع</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setActionError('')
                            setBorrowModalOpen(true)
                        }}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#234B4A] hover:bg-[#1B3B3A] text-white font-semibold text-sm transition-all shadow-sm cursor-pointer"
                    >
                        <Plus className="w-4 h-4 shrink-0" />
                        <span>تسجيل إعارة</span>
                    </button>
                </div>
            </div>

            {/* Tabs & Search Bar Container */}
            {actionError && (
                <div className="bg-[#FCE8E6] border border-red-200 text-[#C5221F] px-4 py-3 rounded-xl text-sm flex items-center justify-between gap-3">
                    <span>{actionError}</span>
                    <button
                        type="button"
                        onClick={() => setActionError('')}
                        className="text-xs font-bold cursor-pointer"
                    >
                        إغلاق
                    </button>
                </div>
            )}

            <div className="bg-white rounded-2xl border border-[#E3E9E5] p-5 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E3E9E5] pb-4">
                    <div className="flex items-center gap-2 bg-[#F5F7F5] p-1 rounded-xl w-fit border border-[#E3E9E5] flex-wrap">
                        <button
                            type="button"
                            onClick={() => setActiveTab('pending')}
                            className={`px-4 py-2 rounded-lg text-sm transition-all cursor-pointer flex items-center gap-2 ${
                                activeTab === 'pending'
                                    ? 'font-semibold bg-white text-[#234B4A] shadow-sm'
                                    : 'font-medium text-[#687773] hover:text-[#263431]'
                            }`}
                        >
                            <span>طلبات الاستعارة</span>
                            {pendingRequests.length > 0 && (
                                <span className="px-2 py-0.5 rounded-full text-xs bg-[#234B4A] text-white">
                                    {pendingRequests.length}
                                </span>
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('active')}
                            className={`px-5 py-2 rounded-lg text-sm transition-all cursor-pointer ${
                                activeTab === 'active'
                                    ? 'font-semibold bg-white text-[#234B4A] shadow-sm'
                                    : 'font-medium text-[#687773] hover:text-[#263431]'
                            }`}
                        >
                            الإعارات الحالية
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('history')}
                            className={`px-5 py-2 rounded-lg text-sm transition-all cursor-pointer ${
                                activeTab === 'history'
                                    ? 'font-semibold bg-white text-[#234B4A] shadow-sm'
                                    : 'font-medium text-[#687773] hover:text-[#263431]'
                            }`}
                        >
                            سجل العمليات
                        </button>
                    </div>

                    <div className="relative w-full sm:w-80">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value)
                                setActiveLimit(ITEMS_BATCH)
                                setHistoryLimit(ITEMS_BATCH)
                            }}
                            placeholder="ابحث باسم المستخدم أو الكتاب"
                            className="w-full pl-4 pr-10 py-2.5 bg-[#F5F7F5] border border-[#E3E9E5] rounded-xl text-sm focus:outline-none focus:border-[#356B64] focus:ring-1 focus:ring-[#356B64] transition-all placeholder:text-[#687773]/70 text-[#263431]"
                        />
                        <Search className="w-4 h-4 text-[#687773] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                </div>

                {/* Tab 0: طلبات الاستعارة المعلقة */}
                {activeTab === 'pending' ? (
                    <div className="overflow-x-auto rounded-xl border border-[#E3E9E5]">
                        <table className="w-full text-right text-sm">
                            <thead className="bg-[#F5F7F5] text-[#687773] font-semibold border-b border-[#E3E9E5]">
                                <tr>
                                    <th className="py-3.5 px-4">اسم المستخدم</th>
                                    <th className="py-3.5 px-4">اسم الكتاب</th>
                                    <th className="py-3.5 px-4">تاريخ الطلب</th>
                                    <th className="py-3.5 px-4 text-center">النسخ المتاحة</th>
                                    <th className="py-3.5 px-4 text-center">الإجراءات</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E3E9E5] bg-white">
                                {filteredPending.map((req) => (
                                    <tr key={req.id} className="hover:bg-[#F5F7F5]/50 transition-colors">
                                        <td className="py-4 px-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 bg-[#DCEAE5]/70 text-[#234B4A]">
                                                    {req.initials}
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-[#263431]">{req.user}</p>
                                                    <p className="text-xs text-[#687773]">
                                                        رقم العضوية: {req.memberId}
                                                        {req.hasOverdue && (
                                                            <span className="text-[#C5221F] font-semibold mr-2">
                                                                • لديه كتب متأخرة
                                                            </span>
                                                        )}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-4 px-4">
                                            <p className="font-semibold text-[#263431]">{req.book}</p>
                                            <p className="text-xs text-[#687773]">التصنيف: {req.category}</p>
                                        </td>
                                        <td className="py-4 px-4 text-[#263431] font-medium">
                                            {req.requestDate}
                                        </td>
                                        <td className="py-4 px-4 text-center font-semibold text-[#234B4A]">
                                            {req.availableCopies}
                                        </td>
                                        <td className="py-4 px-4 text-center">
                                            <div className="flex items-center justify-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleApproveRequest(req.id)}
                                                    disabled={req.availableCopies <= 0 || req.hasOverdue}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#234B4A] hover:bg-[#1B3B3A] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
                                                >
                                                    <Check className="w-3.5 h-3.5" />
                                                    <span>موافقة</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRejectRequest(req.id)}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-300 text-[#C5221F] hover:bg-[#FCE8E6] text-xs font-semibold cursor-pointer"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                    <span>رفض</span>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {filteredPending.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="py-10 text-center text-[#687773] text-sm">
                                            لا توجد طلبات استعارة قيد المراجعة حالياً.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                ) : activeTab === 'active' ? (
                    <div>
                        <div className="overflow-x-auto rounded-xl border border-[#E3E9E5]">
                            <table className="w-full text-right text-sm">
                                <thead className="bg-[#F5F7F5] text-[#687773] font-semibold border-b border-[#E3E9E5]">
                                    <tr>
                                        <th className="py-3.5 px-4">اسم المستخدم</th>
                                        <th className="py-3.5 px-4">اسم الكتاب</th>
                                        <th className="py-3.5 px-4">تاريخ الإعارة</th>
                                        <th className="py-3.5 px-4">موعد الإرجاع المتوقع</th>
                                        <th className="py-3.5 px-4 text-center">حالة الإعارة</th>
                                        <th className="py-3.5 px-4 text-center">الإجراءات</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E3E9E5] bg-white">
                                    {visibleActive.map((loan) => (
                                        <tr key={loan.id} className="hover:bg-[#F5F7F5]/50 transition-colors">
                                            <td className="py-4 px-4">
                                                <div className="flex items-center gap-3">
                                                    <div
                                                        className={`w-9 h-9 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 ${
                                                            loan.late
                                                                ? 'bg-red-100 text-red-700'
                                                                : 'bg-[#DCEAE5]/70 text-[#234B4A]'
                                                        }`}
                                                    >
                                                        {loan.initials}
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-[#263431]">{loan.user}</p>
                                                        <p className="text-xs text-[#687773]">
                                                            رقم العضوية: {loan.memberId}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-4 px-4">
                                                <p className="font-semibold text-[#263431]">{loan.book}</p>
                                                <p className="text-xs text-[#687773]">التصنيف: {loan.category}</p>
                                            </td>
                                            <td className="py-4 px-4 text-[#263431] font-medium">
                                                {loan.borrowDate}
                                            </td>
                                            <td
                                                className={`py-4 px-4 ${
                                                    loan.late
                                                        ? 'text-[#C5221F] font-semibold'
                                                        : 'text-[#263431] font-medium'
                                                }`}
                                            >
                                                {loan.dueDate}
                                            </td>
                                            <td className="py-4 px-4 text-center">
                                                {loan.late ? (
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FCE8E6] text-[#C5221F] border border-red-200">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-[#C5221F]" />
                                                        متأخرة
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E6F4EA] text-[#137333] border border-green-200">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-[#137333]" />
                                                        سارية
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-4 px-4 text-center">
                                                <div className="flex items-center justify-center gap-2 flex-wrap">
                                                    {!loan.late && !loan.renewed && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleAdminRenew(loan.id)}
                                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#234B4A] text-[#234B4A] hover:bg-[#DCEAE5]/60 text-xs font-semibold transition-all cursor-pointer"
                                                        >
                                                            <CalendarPlus className="w-3.5 h-3.5" />
                                                            <span>تجديد الإعارة</span>
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenReturnFor(loan)}
                                                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                                                            loan.late
                                                                ? 'border-red-400 text-red-600 hover:bg-red-600 hover:text-white'
                                                                : 'border-[#356B64] text-[#356B64] hover:bg-[#356B64] hover:text-white'
                                                        }`}
                                                    >
                                                        <RotateCcw className="w-3.5 h-3.5" />
                                                        <span>{loan.late ? 'تسوية الغرامة والإرجاع' : 'تسجيل الإرجاع'}</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {visibleActive.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="py-10 text-center text-[#687773] text-sm">
                                                لا توجد إعارات مطابقة.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 text-xs text-[#687773]">
                            <p>
                                عرض {visibleActive.length} من إجمالي {filteredActive.length} إعارات نشطة في النظام
                            </p>

                            {filteredActive.length > visibleActive.length && (
                                <button
                                    type="button"
                                    onClick={() => setActiveLimit((prev) => prev + ITEMS_BATCH)}
                                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#DCEAE5]/70 hover:bg-[#DCEAE5] text-[#234B4A] font-semibold text-xs cursor-pointer transition-colors"
                                >
                                    <span>View more — عرض 20 أكثر</span>
                                    <ChevronDown className="w-4 h-4" />
                                </button>
                            )}

                            <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-[#137333]" />{' '}
                                    {activeLoans.filter((l) => !l.late).length} إعارات سارية
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-[#C5221F]" />{' '}
                                    {activeLoans.filter((l) => l.late).length} متأخرة
                                </span>
                            </div>
                        </div>
                    </div>
                ) : (
                    /* Tab 2: سجل العمليات */
                    <div>
                        <div className="overflow-x-auto rounded-xl border border-[#E3E9E5]">
                            <table className="w-full text-right text-sm">
                                <thead className="bg-[#F5F7F5] text-[#687773] font-semibold border-b border-[#E3E9E5]">
                                    <tr>
                                        <th className="py-3.5 px-4">اسم المستخدم</th>
                                        <th className="py-3.5 px-4">اسم الكتاب</th>
                                        <th className="py-3.5 px-4 text-center">نوع العملية</th>
                                        <th className="py-3.5 px-4">تاريخ العملية</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E3E9E5] bg-white">
                                    {visibleHistory.map((item) => (
                                        <tr key={item.id} className="hover:bg-[#F5F7F5]/50 transition-colors">
                                            <td className="py-4 px-4 font-semibold text-[#263431]">
                                                {item.user}
                                            </td>
                                            <td className="py-4 px-4 text-[#263431]">{item.book}</td>
                                            <td className="py-4 px-4 text-center">
                                                {item.type === 'إرجاع' ? (
                                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#ECFDF5] text-[#047857] border border-emerald-200">
                                                        إرجاع
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#E0F2FE] text-[#0369A1] border border-sky-200">
                                                        إعارة
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-4 px-4 text-[#687773] font-medium">{item.date}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 text-xs text-[#687773]">
                            <p>
                                عرض {visibleHistory.length} من إجمالي {filteredHistory.length} عملية مسجلة
                            </p>

                            {filteredHistory.length > visibleHistory.length && (
                                <button
                                    type="button"
                                    onClick={() => setHistoryLimit((prev) => prev + ITEMS_BATCH)}
                                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#DCEAE5]/70 hover:bg-[#DCEAE5] text-[#234B4A] font-semibold text-xs cursor-pointer transition-colors"
                                >
                                    <span>View more — عرض 20 أكثر</span>
                                    <ChevronDown className="w-4 h-4" />
                                </button>
                            )}

                            <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-[#0369A1]" /> عمليات الإعارة
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-full bg-[#047857]" /> عمليات الإرجاع
                                </span>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal 1: تسجيل إعارة جديدة */}
            {borrowModalOpen && (
                <div
                    onClick={() => setBorrowModalOpen(false)}
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white w-full max-w-lg rounded-2xl border border-[#E3E9E5] shadow-xl overflow-y-auto max-h-[90vh]"
                    >
                        <div className="px-6 py-5 border-b border-[#E3E9E5] flex items-center justify-between bg-[#F5F7F5]/50">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-[#234B4A] text-white flex items-center justify-center shrink-0">
                                    <Plus className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-base text-[#234B4A]">تسجيل إعارة جديدة</h3>
                                    <p className="text-xs text-[#687773]">
                                        إسناد كتاب متاح لمستخدم مسجل في النظام
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setBorrowModalOpen(false)}
                                className="w-8 h-8 rounded-lg hover:bg-[#E3E9E5] flex items-center justify-center text-[#687773] cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleBorrowSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-[#263431] mb-1.5">
                                    اختيار المستخدم المسجل
                                </label>
                                <select
                                    required
                                    value={borrowForm.userId}
                                    onChange={(e) =>
                                        setBorrowForm((prev) => ({ ...prev, userId: e.target.value }))
                                    }
                                    className="w-full px-3.5 py-2.5 bg-[#F5F7F5] border border-[#E3E9E5] rounded-xl text-sm focus:outline-none focus:border-[#356B64] text-[#263431] font-medium"
                                >
                                    <option value="" disabled>
                                        اختر مستخدماً من القائمة...
                                    </option>
                                    {usersOptions.map((u) => (
                                        <option key={u.id} value={u.id}>
                                            {u.name}
                                        </option>
                                    ))}
                                </select>
                                <p className="text-[11px] text-[#687773] mt-1">
                                    يُسمح فقط بإعارة الكتب للمستخدمين ذوي الحسابات المفعلة.
                                </p>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#263431] mb-1.5">
                                    اختيار الكتاب المتاح
                                </label>
                                <select
                                    required
                                    value={borrowForm.bookId}
                                    onChange={(e) =>
                                        setBorrowForm((prev) => ({ ...prev, bookId: e.target.value }))
                                    }
                                    className="w-full px-3.5 py-2.5 bg-[#F5F7F5] border border-[#E3E9E5] rounded-xl text-sm focus:outline-none focus:border-[#356B64] text-[#263431] font-medium"
                                >
                                    <option value="" disabled>
                                        اختر كتاباً متوفراً للإعارة...
                                    </option>
                                    {booksOptions.map((b) => (
                                        <option key={b.id} value={b.id}>
                                            {b.title}
                                            {b.available !== undefined ? ` (متاح: ${b.available})` : ''}
                                        </option>
                                    ))}
                                </select>
                                <p className="text-[11px] text-[#687773] mt-1">
                                    لا تظهر الكتب التي نفدت جميع نسخها الورقية من الفهرس.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[#263431] mb-1.5">
                                        تاريخ الإعارة
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={borrowForm.borrowDate}
                                        onChange={(e) =>
                                            setBorrowForm((prev) => ({ ...prev, borrowDate: e.target.value }))
                                        }
                                        className="w-full px-3.5 py-2.5 bg-[#F5F7F5] border border-[#E3E9E5] rounded-xl text-sm focus:outline-none focus:border-[#356B64] text-[#263431] font-medium"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[#263431] mb-1.5">
                                        تاريخ الإرجاع المتوقع
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={borrowForm.dueDate}
                                        onChange={(e) =>
                                            setBorrowForm((prev) => ({ ...prev, dueDate: e.target.value }))
                                        }
                                        className="w-full px-3.5 py-2.5 bg-[#F5F7F5] border border-[#E3E9E5] rounded-xl text-sm focus:outline-none focus:border-[#356B64] text-[#263431] font-medium"
                                    />
                                </div>
                            </div>

                            <div className="p-3 bg-[#DCEAE5]/40 rounded-xl border border-[#DCEAE5] flex items-start gap-2 text-xs text-[#263431]">
                                <Info className="w-4 h-4 text-[#234B4A] shrink-0 mt-0.5" />
                                <p>
                                    عند تأكيد الإعارة سيتم خصم نسخة واحدة تلقائياً من إجمالي النسخ المتاحة للكتاب.
                                </p>
                            </div>

                            {actionError && (
                                <p className="text-xs text-[#C5221F] bg-[#FCE8E6] border border-red-200 px-3 py-2 rounded-xl">
                                    {actionError}
                                </p>
                            )}

                            <div className="pt-3 border-t border-[#E3E9E5] flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setBorrowModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl border border-[#E3E9E5] text-[#687773] hover:bg-[#F5F7F5] font-semibold text-sm cursor-pointer"
                                >
                                    إلغاء
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2.5 rounded-xl bg-[#234B4A] hover:bg-[#1B3B3A] text-white font-semibold text-sm shadow-sm cursor-pointer"
                                >
                                    تسجيل الإعارة
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal 2: تسجيل إرجاع كتاب */}
            {returnModalOpen && selectedLoan && (
                <div
                    onClick={() => setReturnModalOpen(false)}
                    className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white w-full max-w-lg rounded-2xl border border-[#E3E9E5] shadow-xl overflow-y-auto max-h-[90vh]"
                    >
                        <div className="px-6 py-5 border-b border-[#E3E9E5] flex items-center justify-between bg-[#F5F7F5]/50">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-[#356B64] text-white flex items-center justify-center shrink-0">
                                    <RotateCcw className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-base text-[#356B64]">تسجيل إرجاع كتاب</h3>
                                    <p className="text-xs text-[#687773]">
                                        إتمام عملية الإرجاع وإعادة الكتاب لرصيد الفهرس
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setReturnModalOpen(false)}
                                className="w-8 h-8 rounded-lg hover:bg-[#E3E9E5] flex items-center justify-center text-[#687773] cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleReturnSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-[#263431] mb-1.5">
                                    اختيار عملية الإعارة من القائمة الحالية
                                </label>
                                <select
                                    value={selectedLoan.id}
                                    onChange={(e) => setSelectedLoanId(Number(e.target.value))}
                                    className="w-full px-3.5 py-2.5 bg-[#F5F7F5] border border-[#E3E9E5] rounded-xl text-sm focus:outline-none focus:border-[#356B64] text-[#263431] font-medium"
                                >
                                    {activeLoans.map((l) => (
                                        <option key={l.id} value={l.id}>
                                            {l.user} - {l.book} ({l.late ? `متأخرة - ${l.dueDate}` : `الاستحقاق: ${l.dueDate}`})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="bg-[#F5F7F5] p-4 rounded-xl border border-[#E3E9E5] space-y-2.5 text-sm">
                                <div className="flex items-center justify-between pb-2 border-b border-[#E3E9E5]/60">
                                    <span className="text-xs text-[#687773]">اسم المستخدم:</span>
                                    <span className="font-semibold text-[#263431]">{selectedLoan.user}</span>
                                </div>
                                <div className="flex items-center justify-between pb-2 border-b border-[#E3E9E5]/60">
                                    <span className="text-xs text-[#687773]">اسم الكتاب:</span>
                                    <span className="font-semibold text-[#263431]">{selectedLoan.book}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-xs text-[#687773]">موعد الإرجاع المتوقع:</span>
                                    <span className="font-semibold text-[#234B4A]">{selectedLoan.dueDate}</span>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#263431] mb-1.5">
                                    تاريخ الإرجاع الفعلي
                                </label>
                                <input
                                    type="date"
                                    required
                                    value={returnDate}
                                    onChange={(e) => setReturnDate(e.target.value)}
                                    className="w-full px-3.5 py-2.5 bg-[#F5F7F5] border border-[#E3E9E5] rounded-xl text-sm focus:outline-none focus:border-[#356B64] text-[#263431] font-medium"
                                />
                            </div>

                            {selectedLoan.late && (
                                <div className="p-3 bg-[#FCE8E6] rounded-xl border border-red-200 flex items-start gap-2 text-xs text-[#C5221F]">
                                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                    <p>
                                        تأخير <strong>{selectedLoan.lateDays} أيام</strong> — الغرامة المستحقة:{' '}
                                        <strong>{selectedLoan.fineAmount} ر.س</strong>. بتأكيد الإرجاع يتم تسوية الغرامة
                                        وإزالة الحظر عن حساب العضو.
                                    </p>
                                </div>
                            )}

                            <div className="p-3 bg-[#DCEAE5]/40 rounded-xl border border-[#DCEAE5] flex items-start gap-2 text-xs text-[#263431]">
                                <CheckCircle2 className="w-4 h-4 text-[#234B4A] shrink-0 mt-0.5" />
                                <p>
                                    عند تأكيد الإرجاع ستتم زيادة نسخة واحدة إلى رصيد الكتاب المتاح، ونقل السجل
                                    مباشرة إلى تبويب سجل العمليات.
                                </p>
                            </div>

                            {actionError && (
                                <p className="text-xs text-[#C5221F] bg-[#FCE8E6] border border-red-200 px-3 py-2 rounded-xl">
                                    {actionError}
                                </p>
                            )}

                            <div className="pt-3 border-t border-[#E3E9E5] flex items-center justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setReturnModalOpen(false)}
                                    className="px-5 py-2.5 rounded-xl border border-[#E3E9E5] text-[#687773] hover:bg-[#F5F7F5] font-semibold text-sm cursor-pointer"
                                >
                                    إلغاء
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2.5 rounded-xl bg-[#356B64] hover:bg-[#234B4A] text-white font-semibold text-sm shadow-sm cursor-pointer"
                                >
                                    {selectedLoan.late ? 'تسوية الغرامة وتأكيد الإرجاع' : 'تأكيد الإرجاع'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
