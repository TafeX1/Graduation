import { useState } from 'react'
import { CheckCircle2, ChevronDown, Info, Plus, RotateCcw, Search, X } from 'lucide-react'

const ITEMS_BATCH = 20

const INITIAL_ACTIVE_LOANS = [
    { id: 1, initials: 'أم', user: 'أحمد خالد المنصور', memberId: '1042', book: 'مقدمة ابن خلدون', category: 'تاريخ وحضارة', borrowDate: '10 مايو 2025', dueDate: '24 مايو 2025', late: false },
    { id: 2, initials: 'سع', user: 'سارة عبد العزيز العتيبي', memberId: '1088', book: 'رياض الصالحين', category: 'علوم الحديث', borrowDate: '12 مايو 2025', dueDate: '26 مايو 2025', late: false },
    { id: 3, initials: 'عس', user: 'عمر عبد الله السالم', memberId: '1102', book: 'البداية والنهاية - المجلد الأول', category: 'موسوعات تاريخية', borrowDate: '18 أبريل 2025', dueDate: '02 مايو 2025', late: true },
    { id: 4, initials: 'فق', user: 'فاطمة إبراهيم القحطاني', memberId: '1150', book: 'قواعد اللغة العربية الميسرة', category: 'علوم اللغات', borrowDate: '08 مايو 2025', dueDate: '22 مايو 2025', late: false },
    { id: 5, initials: 'عش', user: 'عبد الرحمن فهد الشمري', memberId: '1195', book: 'أصول الفقه الإسلامي', category: 'الفقه وأصوله', borrowDate: '20 أبريل 2025', dueDate: '04 مايو 2025', late: true },
    { id: 6, initials: 'خد', user: 'خالد ناصر الدوسري', memberId: '1210', book: 'تعلم لغة بايثون', category: 'البرمجة', borrowDate: '14 مايو 2025', dueDate: '28 مايو 2025', late: false },
    { id: 7, initials: 'مر', user: 'منى عبد الله الرشيد', memberId: '1224', book: 'أساسيات قواعد البيانات', category: 'البرمجة', borrowDate: '11 مايو 2025', dueDate: '25 مايو 2025', late: false },
    { id: 8, initials: 'يغ', user: 'يوسف طارق الغامدي', memberId: '1231', book: 'مدخل إلى علم الفيزياء', category: 'العلوم', borrowDate: '09 مايو 2025', dueDate: '23 مايو 2025', late: false },
    { id: 9, initials: 'نز', user: 'نورة علي الزهراني', memberId: '1245', book: 'مبادئ إدارة الأعمال', category: 'إدارة الأعمال', borrowDate: '15 أبريل 2025', dueDate: '29 أبريل 2025', late: true },
    { id: 10, initials: 'مح', user: 'محمد سعد الحربي', memberId: '1252', book: 'روائع الأدب العربي', category: 'الأدب', borrowDate: '13 مايو 2025', dueDate: '27 مايو 2025', late: false },
    { id: 11, initials: 'رع', user: 'ريم فهد العلي', memberId: '1260', book: 'هياكل البيانات والخوارزميات', category: 'البرمجة', borrowDate: '07 مايو 2025', dueDate: '21 مايو 2025', late: false },
    { id: 12, initials: 'سم', user: 'سلطان حسن المالكي', memberId: '1278', book: 'الكيمياء العضوية الحديثة', category: 'العلوم', borrowDate: '14 مايو 2025', dueDate: '28 مايو 2025', late: false },
    { id: 13, initials: 'عك', user: 'عائشة بدر الكواري', memberId: '1284', book: 'التسويق الرقمي المعاصر', category: 'إدارة الأعمال', borrowDate: '06 مايو 2025', dueDate: '20 مايو 2025', late: false },
    { id: 14, initials: 'فم', user: 'فيصل ماجد المطيري', memberId: '1290', book: 'الذكاء الاصطناعي وتعلم الآلة', category: 'البرمجة', borrowDate: '05 مايو 2025', dueDate: '19 مايو 2025', late: false },
    { id: 15, initials: 'هس', user: 'هند سليمان السبيعي', memberId: '1302', book: 'أصول البحث العلمي الأكاديمي', category: 'الأدب', borrowDate: '04 مايو 2025', dueDate: '18 مايو 2025', late: false },
    { id: 16, initials: 'تع', user: 'تركي عادل العنزي', memberId: '1315', book: 'تاريخ دمشق - ابن عساكر', category: 'التاريخ', borrowDate: '16 أبريل 2025', dueDate: '30 أبريل 2025', late: true },
    { id: 17, initials: 'لح', user: 'لمى حمد الحازمي', memberId: '1328', book: 'لسان العرب - الجزء الثالث', category: 'علوم اللغات', borrowDate: '03 مايو 2025', dueDate: '17 مايو 2025', late: false },
    { id: 18, initials: 'نج', user: 'ناصر جابر الجبر', memberId: '1339', book: 'سير أعلام النبلاء', category: 'التاريخ', borrowDate: '02 مايو 2025', dueDate: '16 مايو 2025', late: false },
    { id: 19, initials: 'دش', user: 'دانة راشد الشهراني', memberId: '1345', book: 'قوة العزيمة', category: 'الفلسفة', borrowDate: '01 مايو 2025', dueDate: '15 مايو 2025', late: false },
    { id: 20, initials: 'بف', user: 'بندر فلاح الفهيد', memberId: '1351', book: 'تاريخ الحضارات', category: 'التاريخ', borrowDate: '10 مايو 2025', dueDate: '24 مايو 2025', late: false },
    { id: 21, initials: 'أس', user: 'أروى سالم السديري', memberId: '1362', book: 'إدارة المشاريع الهندسية', category: 'إدارة الأعمال', borrowDate: '11 مايو 2025', dueDate: '25 مايو 2025', late: false },
    { id: 22, initials: 'مز', user: 'مازن زياد الزامل', memberId: '1377', book: 'الفيزياء الكمية للمبتدئين', category: 'العلوم', borrowDate: '12 مايو 2025', dueDate: '26 مايو 2025', late: false },
    { id: 23, initials: 'غق', user: 'غادة فيصل القرني', memberId: '1389', book: 'نظم التشغيل الحديثة', category: 'البرمجة', borrowDate: '14 مايو 2025', dueDate: '28 مايو 2025', late: false },
]

const INITIAL_HISTORY = [
    { id: 1, user: 'خالد ناصر الدوسري', book: 'شرح ألفية ابن مالك', type: 'إرجاع', date: '14 مايو 2025 - 10:30 صباحاً' },
    { id: 2, user: 'سارة عبد العزيز العتيبي', book: 'رياض الصالحين', type: 'إعارة', date: '12 مايو 2025 - 01:15 ظهراً' },
    { id: 3, user: 'أحمد خالد المنصور', book: 'مقدمة ابن خلدون', type: 'إعارة', date: '10 مايو 2025 - 11:00 صباحاً' },
    { id: 4, user: 'منى عبد الله الرشيد', book: 'تاريخ الأدب العربي', type: 'إرجاع', date: '09 مايو 2025 - 02:45 مساءً' },
    { id: 5, user: 'فاطمة إبراهيم القحطاني', book: 'قواعد اللغة العربية الميسرة', type: 'إعارة', date: '08 مايو 2025 - 09:20 صباحاً' },
    { id: 6, user: 'يوسف طارق الغامدي', book: 'الجامع الصحيح المختصر', type: 'إرجاع', date: '05 مايو 2025 - 12:10 ظهراً' },
    { id: 7, user: 'نورة علي الزهراني', book: 'مبادئ إدارة الأعمال', type: 'إعارة', date: '04 مايو 2025 - 03:00 مساءً' },
    { id: 8, user: 'محمد سعد الحربي', book: 'روائع الأدب العربي', type: 'إرجاع', date: '03 مايو 2025 - 10:05 صباحاً' },
    { id: 9, user: 'ريم فهد العلي', book: 'هياكل البيانات والخوارزميات', type: 'إعارة', date: '02 مايو 2025 - 01:40 ظهراً' },
    { id: 10, user: 'سلطان حسن المالكي', book: 'الكيمياء العضوية الحديثة', type: 'إرجاع', date: '01 مايو 2025 - 11:20 صباحاً' },
    { id: 11, user: 'عائشة بدر الكواري', book: 'التسويق الرقمي المعاصر', type: 'إعارة', date: '30 أبريل 2025 - 09:50 صباحاً' },
    { id: 12, user: 'فيصل ماجد المطيري', book: 'الذكاء الاصطناعي وتعلم الآلة', type: 'إرجاع', date: '29 أبريل 2025 - 04:15 مساءً' },
    { id: 13, user: 'هند سليمان السبيعي', book: 'أصول البحث العلمي الأكاديمي', type: 'إعارة', date: '28 أبريل 2025 - 10:15 صباحاً' },
    { id: 14, user: 'تركي عادل العنزي', book: 'تاريخ دمشق - ابن عساكر', type: 'إرجاع', date: '27 أبريل 2025 - 02:00 مساءً' },
    { id: 15, user: 'لمى حمد الحازمي', book: 'لسان العرب - الجزء الثالث', type: 'إعارة', date: '26 أبريل 2025 - 12:30 ظهراً' },
    { id: 16, user: 'ناصر جابر الجبر', book: 'سير أعلام النبلاء', type: 'إرجاع', date: '25 أبريل 2025 - 09:10 صباحاً' },
    { id: 17, user: 'دانة راشد الشهراني', book: 'قوة العزيمة', type: 'إعارة', date: '24 أبريل 2025 - 01:25 ظهراً' },
    { id: 18, user: 'بندر فلاح الفهيد', book: 'تاريخ الحضارات', type: 'إرجاع', date: '23 أبريل 2025 - 03:45 مساءً' },
    { id: 19, user: 'أروى سالم السديري', book: 'إدارة المشاريع الهندسية', type: 'إعارة', date: '22 أبريل 2025 - 11:10 صباحاً' },
    { id: 20, user: 'مازن زياد الزامل', book: 'الفيزياء الكمية للمبتدئين', type: 'إرجاع', date: '21 أبريل 2025 - 10:00 صباحاً' },
    { id: 21, user: 'غادة فيصل القرني', book: 'نظم التشغيل الحديثة', type: 'إعارة', date: '20 أبريل 2025 - 02:20 مساءً' },
    { id: 22, user: 'عمر عبد الله السالم', book: 'البداية والنهاية - المجلد الأول', type: 'إعارة', date: '18 أبريل 2025 - 09:40 صباحاً' },
    { id: 23, user: 'عبد الرحمن فهد الشمري', book: 'أصول الفقه الإسلامي', type: 'إرجاع', date: '15 أبريل 2025 - 01:05 ظهراً' },
]

const BORROW_USERS = [
    'أحمد خالد المنصور (عضو نشط - 1042)',
    'سارة عبد العزيز العتيبي (عضو نشط - 1088)',
    'عمر عبد الله السالم (عضو نشط - 1102)',
    'فاطمة إبراهيم القحطاني (عضو نشط - 1150)',
    'عبد الرحمن فهد الشمري (عضو نشط - 1195)',
    'خالد ناصر الدوسري (عضو نشط - 1210)',
]

const BORROW_BOOKS = [
    'تاريخ دمشق - ابن عساكر',
    'لسان العرب - ابن منظور',
    'شمس العلوم ودواء كلام العرب - نشوان الحميري',
    'الجامع المسند الصحيح - الإمام البخاري',
    'سير أعلام النبلاء - الذهبي',
]

export default function BorrowingManagement() {
    const [activeTab, setActiveTab] = useState('active')
    const [search, setSearch] = useState('')
    const [activeLoans, setActiveLoans] = useState(INITIAL_ACTIVE_LOANS)
    const [history, setHistory] = useState(INITIAL_HISTORY)

    const [activeLimit, setActiveLimit] = useState(ITEMS_BATCH)
    const [historyLimit, setHistoryLimit] = useState(ITEMS_BATCH)

    const [borrowModalOpen, setBorrowModalOpen] = useState(false)
    const [borrowForm, setBorrowForm] = useState({
        user: '',
        book: '',
        borrowDate: '2025-05-15',
        dueDate: '2025-05-29',
    })

    const [returnModalOpen, setReturnModalOpen] = useState(false)
    const [selectedLoanId, setSelectedLoanId] = useState(INITIAL_ACTIVE_LOANS[0].id)
    const [returnDate, setReturnDate] = useState('2025-05-15')

    const q = search.trim().toLowerCase()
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
        setSelectedLoanId(loan.id)
        setReturnModalOpen(true)
    }

    const handleBorrowSubmit = (e) => {
        e.preventDefault()
        if (!borrowForm.user || !borrowForm.book) return
        const cleanUser = borrowForm.user.split('(')[0].trim()
        const cleanBook = borrowForm.book.split(' - ')[0].trim()
        const initials = cleanUser
            .split(' ')
            .slice(0, 2)
            .map((w) => w[0])
            .join('')

        const newLoan = {
            id: Date.now(),
            initials,
            user: cleanUser,
            memberId: String(Math.floor(1400 + Math.random() * 500)),
            book: cleanBook,
            category: 'المكتبة المركزية',
            borrowDate: borrowForm.borrowDate,
            dueDate: borrowForm.dueDate,
            late: false,
        }

        setActiveLoans((prev) => [newLoan, ...prev])
        setHistory((prev) => [
            {
                id: Date.now(),
                user: cleanUser,
                book: cleanBook,
                type: 'إعارة',
                date: `${borrowForm.borrowDate} - مسجلة الآن`,
            },
            ...prev,
        ])
        setBorrowModalOpen(false)
        setBorrowForm({ user: '', book: '', borrowDate: '2025-05-15', dueDate: '2025-05-29' })
    }

    const handleReturnSubmit = (e) => {
        e.preventDefault()
        if (!selectedLoan) return
        setActiveLoans((prev) => prev.filter((l) => l.id !== selectedLoan.id))
        setHistory((prev) => [
            {
                id: Date.now(),
                user: selectedLoan.user,
                book: selectedLoan.book,
                type: 'إرجاع',
                date: `${returnDate} - تم الإرجاع`,
            },
            ...prev,
        ])
        setReturnModalOpen(false)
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
                        onClick={() => setBorrowModalOpen(true)}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#234B4A] hover:bg-[#1B3B3A] text-white font-semibold text-sm transition-all shadow-sm cursor-pointer"
                    >
                        <Plus className="w-4 h-4 shrink-0" />
                        <span>تسجيل إعارة</span>
                    </button>
                </div>
            </div>

            {/* Tabs & Search Bar Container */}
            <div className="bg-white rounded-2xl border border-[#E3E9E5] p-5 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E3E9E5] pb-4">
                    <div className="flex items-center gap-2 bg-[#F5F7F5] p-1 rounded-xl w-fit border border-[#E3E9E5]">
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

                {/* Tab 1: الإعارات الحالية */}
                {activeTab === 'active' ? (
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
                                                    <span>تسجيل الإرجاع</span>
                                                </button>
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
                        className="bg-white w-full max-w-lg rounded-2xl border border-[#E3E9E5] shadow-xl overflow-hidden"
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
                                    value={borrowForm.user}
                                    onChange={(e) =>
                                        setBorrowForm((prev) => ({ ...prev, user: e.target.value }))
                                    }
                                    className="w-full px-3.5 py-2.5 bg-[#F5F7F5] border border-[#E3E9E5] rounded-xl text-sm focus:outline-none focus:border-[#356B64] text-[#263431] font-medium"
                                >
                                    <option value="" disabled>
                                        اختر مستخدماً من القائمة...
                                    </option>
                                    {BORROW_USERS.map((u) => (
                                        <option key={u} value={u}>
                                            {u}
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
                                    value={borrowForm.book}
                                    onChange={(e) =>
                                        setBorrowForm((prev) => ({ ...prev, book: e.target.value }))
                                    }
                                    className="w-full px-3.5 py-2.5 bg-[#F5F7F5] border border-[#E3E9E5] rounded-xl text-sm focus:outline-none focus:border-[#356B64] text-[#263431] font-medium"
                                >
                                    <option value="" disabled>
                                        اختر كتاباً متوفراً للإعارة...
                                    </option>
                                    {BORROW_BOOKS.map((b) => (
                                        <option key={b} value={b}>
                                            {b}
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
                        className="bg-white w-full max-w-lg rounded-2xl border border-[#E3E9E5] shadow-xl overflow-hidden"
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

                            <div className="p-3 bg-[#DCEAE5]/40 rounded-xl border border-[#DCEAE5] flex items-start gap-2 text-xs text-[#263431]">
                                <CheckCircle2 className="w-4 h-4 text-[#234B4A] shrink-0 mt-0.5" />
                                <p>
                                    عند تأكيد الإرجاع ستتم زيادة نسخة واحدة إلى رصيد الكتاب المتاح، ونقل السجل
                                    مباشرة إلى تبويب سجل العمليات.
                                </p>
                            </div>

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
                                    تأكيد الإرجاع
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
