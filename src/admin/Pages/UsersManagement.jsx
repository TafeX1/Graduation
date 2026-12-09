import { useState } from 'react'
import {
    AlertTriangle,
    ChevronLeft,
    ChevronRight,
    Edit,
    Eye,
    Search,
    Shield,
    ShieldCheck,
    Trash2,
    UserCircle2,
    X,
} from 'lucide-react'

const USERS_PER_PAGE = 10

const INITIAL_USERS = [
    {
        id: 1,
        initials: 'أم',
        firstName: 'أحمد',
        lastName: 'المنصور',
        fullName: 'أحمد خالد المنصور',
        email: 'أحمد.المنصور@المكتبة.السعودية',
        phone: '+966 50 123 4567',
        age: '28',
        regDate: '١٥ يناير ٢٠٢٥',
        role: 'user',
        highlight: true,
    },
    {
        id: 2,
        initials: 'سع',
        firstName: 'سارة',
        lastName: 'العتيبي',
        fullName: 'سارة عبد العزيز العتيبي',
        email: 'سارة.العتيبي@المكتبة.السعودية',
        phone: '+966 55 987 6543',
        age: '24',
        regDate: '١٢ يناير ٢٠٢٥',
        role: 'admin',
        highlight: false,
    },
    {
        id: 3,
        initials: 'عس',
        firstName: 'عمر',
        lastName: 'السالم',
        fullName: 'عمر عبد الله السالم',
        email: 'عمر.السالم@المكتبة.السعودية',
        phone: '+966 54 321 0987',
        age: '31',
        regDate: '٠٨ يناير ٢٠٢٥',
        role: 'user',
        highlight: true,
    },
    {
        id: 4,
        initials: 'فق',
        firstName: 'فاطمة',
        lastName: 'القحطاني',
        fullName: 'فاطمة إبراهيم القحطاني',
        email: 'فاطمة.القحطاني@المكتبة.السعودية',
        phone: '+966 56 654 3210',
        age: '22',
        regDate: '٠٣ يناير ٢٠٢٥',
        role: 'user',
        highlight: false,
    },
    {
        id: 5,
        initials: 'عش',
        firstName: 'عبد الرحمن',
        lastName: 'الشمري',
        fullName: 'عبد الرحمن فهد الشمري',
        email: 'عبدالرحمن.الشمري@المكتبة.السعودية',
        phone: '+966 53 112 2334',
        age: '27',
        regDate: '٢٨ ديسمبر ٢٠٢٤',
        role: 'user',
        highlight: true,
    },
    {
        id: 6,
        initials: 'خد',
        firstName: 'خالد',
        lastName: 'الدوسري',
        fullName: 'خالد ناصر الدوسري',
        email: 'خالد.الدوسري@المكتبة.السعودية',
        phone: '+966 50 445 8899',
        age: '29',
        regDate: '٢٢ ديسمبر ٢٠٢٤',
        role: 'user',
        highlight: false,
    },
    {
        id: 7,
        initials: 'مر',
        firstName: 'منى',
        lastName: 'الرشيد',
        fullName: 'منى عبد الله الرشيد',
        email: 'منى.الرشيد@المكتبة.السعودية',
        phone: '+966 55 332 1190',
        age: '26',
        regDate: '١٩ ديسمبر ٢٠٢٤',
        role: 'user',
        highlight: true,
    },
    {
        id: 8,
        initials: 'يغ',
        firstName: 'يوسف',
        lastName: 'الغامدي',
        fullName: 'يوسف طارق الغامدي',
        email: 'يوسف.الغامدي@المكتبة.السعودية',
        phone: '+966 54 776 3211',
        age: '33',
        regDate: '١٤ ديسمبر ٢٠٢٤',
        role: 'user',
        highlight: false,
    },
    {
        id: 9,
        initials: 'نز',
        firstName: 'نورة',
        lastName: 'الزهراني',
        fullName: 'نورة علي الزهراني',
        email: 'نورة.الزهراني@المكتبة.السعودية',
        phone: '+966 56 209 4412',
        age: '25',
        regDate: '١٠ ديسمبر ٢٠٢٤',
        role: 'user',
        highlight: true,
    },
    {
        id: 10,
        initials: 'مح',
        firstName: 'محمد',
        lastName: 'الحربي',
        fullName: 'محمد سعد الحربي',
        email: 'محمد.الحربي@المكتبة.السعودية',
        phone: '+966 53 901 6677',
        age: '30',
        regDate: '٠٥ ديسمبر ٢٠٢٤',
        role: 'user',
        highlight: false,
    },
    {
        id: 11,
        initials: 'رع',
        firstName: 'ريم',
        lastName: 'العلي',
        fullName: 'ريم فهد العلي',
        email: 'ريم.العلي@المكتبة.السعودية',
        phone: '+966 50 887 2210',
        age: '23',
        regDate: '٠١ ديسمبر ٢٠٢٤',
        role: 'user',
        highlight: true,
    },
    {
        id: 12,
        initials: 'سم',
        firstName: 'سلطان',
        lastName: 'المالكي',
        fullName: 'سلطان حسن المالكي',
        email: 'سلطان.المالكي@المكتبة.السعودية',
        phone: '+966 55 612 9087',
        age: '34',
        regDate: '٢٥ نوفمبر ٢٠٢٤',
        role: 'user',
        highlight: false,
    },
]

export default function UsersManagement({ onNavigateHome }) {
    const [users, setUsers] = useState(INITIAL_USERS)
    const [search, setSearch] = useState('')
    const [currentPage, setCurrentPage] = useState(1)
    const [viewUser, setViewUser] = useState(null)
    const [editUser, setEditUser] = useState(null)
    const [deleteUser, setDeleteUser] = useState(null)
    const [roleTargetUser, setRoleTargetUser] = useState(null)

    const filteredUsers = users.filter((u) => {
        const q = search.trim().toLowerCase()
        if (!q) return true
        return (
            u.fullName.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.phone.includes(q)
        )
    })

    const totalPages = Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE))
    const safePage = Math.min(currentPage, totalPages)
    const startIndex = (safePage - 1) * USERS_PER_PAGE
    const paginatedUsers = filteredUsers.slice(startIndex, startIndex + USERS_PER_PAGE)

    const handleEditSubmit = (e) => {
        e.preventDefault()
        if (!editUser) return
        setUsers((prev) =>
            prev.map((u) =>
                u.id === editUser.id
                    ? {
                          ...editUser,
                          fullName: `${editUser.firstName} ${editUser.lastName}`.trim(),
                      }
                    : u
            )
        )
        setEditUser(null)
    }

    const handleConfirmDelete = () => {
        if (!deleteUser) return
        setUsers((prev) => prev.filter((u) => u.id !== deleteUser.id))
        setDeleteUser(null)
    }

    const handleConfirmRoleChange = () => {
        if (!roleTargetUser) return
        const nextRole = roleTargetUser.role === 'admin' ? 'user' : 'admin'
        setUsers((prev) =>
            prev.map((u) => (u.id === roleTargetUser.id ? { ...u, role: nextRole } : u))
        )
        setRoleTargetUser(null)
    }

    return (
        <div className="px-6 lg:px-10 py-6 flex flex-col gap-6 max-w-7xl mx-auto w-full">
            {/* مسار التنقل والترويسة */}
            <div className="flex flex-col gap-1">
                <nav className="flex items-center gap-2 text-[#414848] text-[13px] font-medium">
                    <button
                        type="button"
                        onClick={onNavigateHome}
                        className="hover:text-[#073434] transition-colors cursor-pointer"
                    >
                        الرئيسية
                    </button>
                    <span className="text-[#414848]/40">/</span>
                    <span className="text-[#073434] font-semibold">إدارة المستخدمين</span>
                </nav>
                <div className="mt-1">
                    <h1 className="text-[28px] sm:text-[32px] text-[#101e1b] font-semibold tracking-tight">
                        إدارة المستخدمين
                    </h1>
                    <p className="text-[15px] text-[#414848] mt-1">
                        عرض وإدارة بيانات المستخدمين وتعيين صلاحيات المسؤولين في المكتبة
                    </p>
                </div>
            </div>

            {/* مربع البحث */}
            <div className="w-full">
                <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-sm overflow-hidden transition-all focus-within:shadow-md">
                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-[#414848]">
                        <Search className="w-5 h-5" />
                    </div>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value)
                            setCurrentPage(1)
                        }}
                        placeholder="ابحث بالاسم أو البريد الإلكتروني..."
                        className="w-full bg-transparent py-3.5 pr-12 pl-24 text-[14px] text-[#101e1b] placeholder:text-[#414848]/70 focus:outline-none"
                    />
                    <div className="absolute inset-y-0 left-0 flex items-center pl-4">
                        <span className="text-[11px] text-[#414848]/60 hidden sm:inline-block">
                            تصفح فوري
                        </span>
                    </div>
                </div>
            </div>

            {/* جدول بيانات المستخدمين */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden flex flex-col">
                <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                        <thead>
                            <tr className="bg-[#e7f7f2] text-[#414848] text-[13px]">
                                <th className="py-4 px-6 font-semibold">اسم المستخدم</th>
                                <th className="py-4 px-6 font-semibold">البريد الإلكتروني</th>
                                <th className="py-4 px-6 font-semibold">رقم الهاتف</th>
                                <th className="py-4 px-6 font-semibold">العمر</th>
                                <th className="py-4 px-6 font-semibold">تاريخ التسجيل</th>
                                <th className="py-4 px-6 font-semibold text-center">الإجراءات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e1f1ec] text-[14px] text-[#101e1b]">
                            {paginatedUsers.map((user) => {
                                const isAdmin = user.role === 'admin'
                                return (
                                    <tr key={user.id} className="hover:bg-[#e7f7f2]/50 transition-colors">
                                        <td className="py-4 px-6">
                                            <div className="flex items-center gap-3.5">
                                                <div
                                                    className={`w-10 h-10 rounded-full flex items-center justify-center text-[15px] font-bold shrink-0 ${
                                                        isAdmin
                                                            ? 'bg-[#234b4a] text-white'
                                                            : user.highlight
                                                                ? 'bg-[#b3ebe1] text-[#366c65]'
                                                                : 'bg-[#d6e6e1] text-[#414848]'
                                                    }`}
                                                >
                                                    {user.initials}
                                                </div>
                                                <div className="flex flex-col min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[15px] font-semibold text-[#101e1b] truncate">
                                                            {user.fullName}
                                                        </span>
                                                        {isAdmin && (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#234b4a] text-white text-[10px] font-medium shrink-0">
                                                                <ShieldCheck className="w-3 h-3" />
                                                                مسؤول
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="text-[11px] text-[#414848]">
                                                        {isAdmin ? 'مسؤول إدارة النظام' : 'عضو نشط'}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="py-4 px-6 text-[#414848]">{user.email}</td>
                                        <td
                                            className="py-4 px-6 text-[#414848] font-mono text-right whitespace-nowrap"
                                            dir="ltr"
                                        >
                                            {user.phone}
                                        </td>
                                        <td className="py-4 px-6 text-[#414848] whitespace-nowrap">
                                            {user.age} سنة
                                        </td>
                                        <td className="py-4 px-6 text-[#414848] whitespace-nowrap">
                                            {user.regDate}
                                        </td>
                                        <td className="py-4 px-6">
                                            <div className="flex items-center justify-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setViewUser(user)}
                                                    title="عرض التفاصيل"
                                                    className="w-9 h-9 rounded-lg text-gray-500 hover:text-teal-700 hover:bg-[#e1f1ec] transition-all flex items-center justify-center cursor-pointer"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setRoleTargetUser(user)}
                                                    title={
                                                        isAdmin ? 'إلغاء صلاحية المسؤول' : 'تعيين كمسؤول (Admin)'
                                                    }
                                                    className={`w-9 h-9 rounded-lg transition-all flex items-center justify-center cursor-pointer ${
                                                        isAdmin
                                                            ? 'bg-[#234b4a] text-white hover:bg-[#316760]'
                                                            : 'text-[#234b4a] hover:bg-[#e1f1ec]'
                                                    }`}
                                                >
                                                    {isAdmin ? (
                                                        <ShieldCheck className="w-4 h-4" />
                                                    ) : (
                                                        <Shield className="w-4 h-4" />
                                                    )}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEditUser({ ...user })}
                                                    title="تعديل"
                                                    className="w-9 h-9 rounded-lg text-teal-600 hover:text-teal-800 hover:bg-[#e1f1ec] transition-all flex items-center justify-center cursor-pointer"
                                                >
                                                    <Edit className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteUser(user)}
                                                    title="حذف"
                                                    className="w-9 h-9 rounded-lg text-rose-600 hover:text-rose-800 hover:bg-[#ffdad6]/40 transition-all flex items-center justify-center cursor-pointer"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}
                            {paginatedUsers.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="py-10 text-center text-[#414848] text-sm">
                                        لا يوجد مستخدمون مطابقون لنتيجة البحث.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* ترقيم الصفحات */}
                <div className="px-6 py-4 bg-white flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#e1f1ec]">
                    <span className="text-[13px] text-[#414848]">
                        {filteredUsers.length === 0 ? (
                            'لا توجد نتائج'
                        ) : (
                            <>
                                عرض{' '}
                                <span className="font-semibold text-[#101e1b]">
                                    {startIndex + 1} -{' '}
                                    {Math.min(startIndex + USERS_PER_PAGE, filteredUsers.length)}
                                </span>{' '}
                                من أصل <span className="font-semibold text-[#101e1b]">{filteredUsers.length}</span>{' '}
                                مستخدم
                            </>
                        )}
                    </span>
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            disabled={safePage === 1}
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            className="px-3 py-1.5 rounded-lg flex items-center gap-1 text-[13px] text-[#414848] hover:text-[#101e1b] hover:bg-[#e1f1ec] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                        >
                            <ChevronRight className="w-4 h-4" />
                            <span>السابق</span>
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                            <button
                                key={page}
                                type="button"
                                onClick={() => setCurrentPage(page)}
                                className={`w-9 h-9 rounded-lg flex items-center justify-center text-[13px] cursor-pointer transition-colors ${
                                    safePage === page
                                        ? 'bg-[#234b4a] text-white font-semibold shadow-sm'
                                        : 'text-[#414848] hover:bg-[#e1f1ec]'
                                }`}
                            >
                                {page}
                            </button>
                        ))}
                        <button
                            type="button"
                            disabled={safePage === totalPages}
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            className="px-3 py-1.5 rounded-lg flex items-center gap-1 text-[13px] text-[#414848] hover:text-[#101e1b] hover:bg-[#e1f1ec] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
                        >
                            <span>التالي</span>
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Modal 1: عرض تفاصيل المستخدم */}
            {viewUser && (
                <div
                    onClick={() => setViewUser(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#253330]/40 backdrop-blur-sm"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden"
                    >
                        <div className="px-6 py-4 bg-[#e7f7f2] flex items-center justify-between">
                            <div className="flex items-center gap-2 text-[#073434]">
                                <UserCircle2 className="w-6 h-6" />
                                <h2 className="text-[20px] text-[#101e1b] font-semibold">
                                    تفاصيل بيانات المستخدم
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setViewUser(null)}
                                className="p-1.5 rounded-lg text-[#414848] hover:bg-[#e1f1ec] cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 flex flex-col gap-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1">
                                    <span className="text-[11px] text-[#414848]">الاسم الأول</span>
                                    <div className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b]">
                                        {viewUser.firstName}
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-[11px] text-[#414848]">الاسم الأخير</span>
                                    <div className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b]">
                                        {viewUser.lastName}
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1">
                                    <span className="text-[11px] text-[#414848]">العمر</span>
                                    <div className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b]">
                                        {viewUser.age} سنة
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-[11px] text-[#414848]">رقم الهاتف</span>
                                    <div
                                        dir="ltr"
                                        className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b] font-mono text-right"
                                    >
                                        {viewUser.phone}
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1">
                                    <span className="text-[11px] text-[#414848]">الصلاحية</span>
                                    <div className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b]">
                                        {viewUser.role === 'admin' ? 'مسؤول (Admin)' : 'مستخدم عادي'}
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <span className="text-[11px] text-[#414848]">تاريخ التسجيل</span>
                                    <div className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b]">
                                        {viewUser.regDate}
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col gap-1">
                                <span className="text-[11px] text-[#414848]">البريد الإلكتروني</span>
                                <div className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b]">
                                    {viewUser.email}
                                </div>
                            </div>
                        </div>

                        <div className="px-6 py-4 bg-[#e7f7f2] flex justify-end">
                            <button
                                type="button"
                                onClick={() => setViewUser(null)}
                                className="px-6 py-2 rounded-lg bg-[#e1f1ec] text-[#101e1b] hover:bg-[#dcece7] text-[13px] font-medium cursor-pointer"
                            >
                                إغلاق
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal 2: تعديل بيانات المستخدم */}
            {editUser && (
                <div
                    onClick={() => setEditUser(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#253330]/40 backdrop-blur-sm"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden"
                    >
                        <div className="px-6 py-4 bg-[#e7f7f2] flex items-center justify-between">
                            <div className="flex items-center gap-2 text-[#073434]">
                                <Edit className="w-5 h-5" />
                                <h2 className="text-[20px] text-[#101e1b] font-semibold">
                                    تعديل بيانات المستخدم
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditUser(null)}
                                className="p-1.5 rounded-lg text-[#414848] hover:bg-[#e1f1ec] cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleEditSubmit} className="p-6 flex flex-col gap-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-[13px] font-medium text-[#101e1b]">الاسم الأول</label>
                                    <input
                                        type="text"
                                        required
                                        value={editUser.firstName}
                                        onChange={(e) =>
                                            setEditUser((prev) => ({ ...prev, firstName: e.target.value }))
                                        }
                                        className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b] focus:outline-none focus:ring-2 focus:ring-[#073434]/20"
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-[13px] font-medium text-[#101e1b]">الاسم الأخير</label>
                                    <input
                                        type="text"
                                        required
                                        value={editUser.lastName}
                                        onChange={(e) =>
                                            setEditUser((prev) => ({ ...prev, lastName: e.target.value }))
                                        }
                                        className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b] focus:outline-none focus:ring-2 focus:ring-[#073434]/20"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-[13px] font-medium text-[#101e1b]">العمر</label>
                                    <input
                                        type="number"
                                        min="10"
                                        max="100"
                                        required
                                        value={editUser.age}
                                        onChange={(e) =>
                                            setEditUser((prev) => ({ ...prev, age: e.target.value }))
                                        }
                                        className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b] focus:outline-none focus:ring-2 focus:ring-[#073434]/20"
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-[13px] font-medium text-[#101e1b]">رقم الهاتف</label>
                                    <input
                                        type="tel"
                                        dir="ltr"
                                        required
                                        value={editUser.phone}
                                        onChange={(e) =>
                                            setEditUser((prev) => ({ ...prev, phone: e.target.value }))
                                        }
                                        className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b] font-mono text-right focus:outline-none focus:ring-2 focus:ring-[#073434]/20"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-[13px] font-medium text-[#101e1b]">
                                        البريد الإلكتروني
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={editUser.email}
                                        onChange={(e) =>
                                            setEditUser((prev) => ({ ...prev, email: e.target.value }))
                                        }
                                        className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b] focus:outline-none focus:ring-2 focus:ring-[#073434]/20"
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-[13px] font-medium text-[#101e1b]">
                                        دور المستخدم
                                    </label>
                                    <select
                                        value={editUser.role}
                                        onChange={(e) =>
                                            setEditUser((prev) => ({ ...prev, role: e.target.value }))
                                        }
                                        className="p-2.5 bg-[#e7f7f2] rounded-lg text-[14px] text-[#101e1b] focus:outline-none focus:ring-2 focus:ring-[#073434]/20"
                                    >
                                        <option value="user">مستخدم عادي</option>
                                        <option value="admin">مسؤول (Admin)</option>
                                    </select>
                                </div>
                            </div>

                            <div className="pt-4 flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setEditUser(null)}
                                    className="px-6 py-2 rounded-lg bg-[#e1f1ec] text-[#101e1b] hover:bg-[#dcece7] text-[13px] font-medium cursor-pointer"
                                >
                                    إلغاء
                                </button>
                                <button
                                    type="submit"
                                    className="px-6 py-2 rounded-lg bg-[#234b4a] text-white hover:bg-[#316760] text-[13px] font-medium shadow-sm cursor-pointer"
                                >
                                    حفظ التعديلات
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal 3: تأكيد الحذف */}
            {deleteUser && (
                <div
                    onClick={() => setDeleteUser(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#253330]/40 backdrop-blur-sm"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-xl shadow-xl max-w-md w-full p-8 flex flex-col items-center text-center"
                    >
                        <div className="w-14 h-14 rounded-full bg-[#ffdad6] text-[#ba1a1a] flex items-center justify-center mb-4">
                            <AlertTriangle className="w-7 h-7" />
                        </div>
                        <h3 className="text-[20px] text-[#101e1b] font-semibold mb-1">تأكيد الحذف</h3>
                        <p className="text-[14px] text-[#414848] mb-3">
                            هل أنت متأكد من حذف المستخدم{' '}
                            <span className="font-semibold text-[#101e1b]">{deleteUser.fullName}</span>؟
                        </p>
                        <p className="text-[11px] text-[#ba1a1a] mb-6">
                            لن تتمكن من التراجع عن هذه الخطوة بعد التأكيد.
                        </p>
                        <div className="flex items-center gap-2.5 w-full">
                            <button
                                type="button"
                                onClick={() => setDeleteUser(null)}
                                className="flex-1 py-2.5 rounded-lg bg-[#e1f1ec] text-[#101e1b] hover:bg-[#dcece7] text-[13px] font-medium cursor-pointer"
                            >
                                إلغاء
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDelete}
                                className="flex-1 py-2.5 rounded-lg bg-[#ba1a1a] text-white hover:opacity-90 text-[13px] font-medium shadow-sm cursor-pointer"
                            >
                                تأكيد الحذف
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal 4: تأكيد تغيير صلاحية المسؤول */}
            {roleTargetUser && (
                <div
                    onClick={() => setRoleTargetUser(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#253330]/40 backdrop-blur-sm"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-xl shadow-xl max-w-md w-full p-8 flex flex-col items-center text-center"
                    >
                        <div className="w-14 h-14 rounded-full bg-[#e1f1ec] text-[#234b4a] flex items-center justify-center mb-4">
                            <ShieldCheck className="w-7 h-7" />
                        </div>
                        <h3 className="text-[20px] text-[#101e1b] font-semibold mb-1">
                            {roleTargetUser.role === 'admin'
                                ? 'إزالة صلاحية المسؤول'
                                : 'تعيين المستخدم كمسؤول'}
                        </h3>
                        <p className="text-[14px] text-[#414848] mb-6">
                            {roleTargetUser.role === 'admin' ? (
                                <>
                                    هل تريد سحب صلاحيات المسؤول من{' '}
                                    <span className="font-semibold text-[#101e1b]">
                                        {roleTargetUser.fullName}
                                    </span>{' '}
                                    وإرجاعه كمستخدم عادي؟
                                </>
                            ) : (
                                <>
                                    هل تريد ترقية{' '}
                                    <span className="font-semibold text-[#101e1b]">
                                        {roleTargetUser.fullName}
                                    </span>{' '}
                                    إلى <strong>مسؤول (Admin)</strong> ليتمكن من إدارة المكتبة معك؟
                                </>
                            )}
                        </p>
                        <div className="flex items-center gap-2.5 w-full">
                            <button
                                type="button"
                                onClick={() => setRoleTargetUser(null)}
                                className="flex-1 py-2.5 rounded-lg bg-[#e1f1ec] text-[#101e1b] hover:bg-[#dcece7] text-[13px] font-medium cursor-pointer"
                            >
                                إلغاء
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmRoleChange}
                                className="flex-1 py-2.5 rounded-lg bg-[#234b4a] text-white hover:bg-[#316760] text-[13px] font-medium shadow-sm cursor-pointer"
                            >
                                تأكيد
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
