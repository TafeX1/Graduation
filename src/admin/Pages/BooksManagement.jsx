import { useEffect, useState } from 'react'
import { apiRequest } from '../../utils/api'
import {
    AlertTriangle,
    BookOpen,
    ChevronLeft,
    ChevronRight,
    CloudUpload,
    Edit,
    Eye,
    Filter,
    FolderPlus,
    Layers,
    Link2,
    Plus,
    Search,
    SlidersHorizontal,
    Trash2,
    X,
} from 'lucide-react'

const BOOKS_PER_PAGE = 10

function getBookStatus(available) {
    if (available === 0) return 'غير متاح'
    if (available <= 3) return 'متاح (نسخ محدودة)'
    return 'متاح'
}

export default function BooksManagement({ onNavigateHome }) {
    const [activeTab, setActiveTab] = useState('books')
    const [books, setBooks] = useState([])
    const [categories, setCategories] = useState([])

    const [search, setSearch] = useState('')
    const [categoryFilter, setCategoryFilter] = useState('all')
    const [statusFilter, setStatusFilter] = useState('all')
    const [currentPage, setCurrentPage] = useState(1)

    const [bookModalOpen, setBookModalOpen] = useState(false)
    const [editingBookId, setEditingBookId] = useState(null)
    const [bookForm, setBookForm] = useState({
        title: '',
        author: '',
        category: 'البرمجة وعلوم الحاسب',
        total: '10',
        available: '10',
        description: '',
        coverImage: '',
    })
    const [coverError, setCoverError] = useState('')
    const [formError, setFormError] = useState('')

    const [detailBook, setDetailBook] = useState(null)
    const [deleteBookTarget, setDeleteBookTarget] = useState(null)

    const [categoryModalOpen, setCategoryModalOpen] = useState(false)
    const [editingCategoryId, setEditingCategoryId] = useState(null)
    const [categoryForm, setCategoryForm] = useState({ name: '', description: '' })
    const [deleteWarningCat, setDeleteWarningCat] = useState(null)
    const [deleteConfirmCat, setDeleteConfirmCat] = useState(null)

    const refreshBooksAndCategories = async () => {
        try {
            const data = await apiRequest('/api/books')
            if (data.books) setBooks(data.books)
            if (data.categories) setCategories(data.categories)
        } catch {
            // ignore
        }
    }

    useEffect(() => {
        let active = true
        async function loadInitialBooks() {
            try {
                const data = await apiRequest('/api/books')
                if (!active) return
                if (data.books) setBooks(data.books)
                if (data.categories) setCategories(data.categories)
            } catch {
                // ignore
            }
        }
        loadInitialBooks()
        return () => {
            active = false
        }
    }, [])

    const filteredBooks = books.filter((book) => {
        const q = search.trim().toLowerCase()
        const matchesSearch =
            !q || book.title.toLowerCase().includes(q) || book.author.toLowerCase().includes(q)
        const matchesCategory = categoryFilter === 'all' || book.category === categoryFilter
        const status = getBookStatus(book.available)
        const matchesStatus = statusFilter === 'all' || status === statusFilter
        return matchesSearch && matchesCategory && matchesStatus
    })

    const totalPages = Math.max(1, Math.ceil(filteredBooks.length / BOOKS_PER_PAGE))
    const safePage = Math.min(currentPage, totalPages)
    const startIndex = (safePage - 1) * BOOKS_PER_PAGE
    const paginatedBooks = filteredBooks.slice(startIndex, startIndex + BOOKS_PER_PAGE)

    const openAddBook = () => {
        setEditingBookId(null)
        setCoverError('')
        setFormError('')
        setBookForm({
            title: '',
            author: '',
            category: categories[0]?.name || 'البرمجة وعلوم الحاسب',
            total: '',
            available: '',
            description: '',
            coverImage: '',
        })
        setBookModalOpen(true)
    }

    const openEditBook = (book) => {
        setEditingBookId(book.id)
        setCoverError('')
        setFormError('')
        setBookForm({
            title: book.title,
            author: book.author,
            category: book.category,
            total: String(book.total),
            available: String(book.available),
            description: book.description || '',
            coverImage: book.coverImage || '',
        })
        setBookModalOpen(true)
    }

    const handleCoverFileChange = (e) => {
        const file = e.target.files?.[0]
        if (!file) return
        if (!file.type.startsWith('image/')) {
            setCoverError('يرجى اختيار ملف صورة صالح (JPG / PNG / WebP)')
            return
        }
        if (file.size > 2 * 1024 * 1024) {
            setCoverError('حجم الصورة يتجاوز الحد الأقصى (2 ميجابايت)')
            return
        }
        setCoverError('')
        const reader = new FileReader()
        reader.onload = () => {
            setBookForm((prev) => ({ ...prev, coverImage: String(reader.result || '') }))
        }
        reader.readAsDataURL(file)
    }

    const handleBookSubmit = async (e) => {
        e.preventDefault()
        const totalNum = Math.max(1, Number(bookForm.total) || 1)
        const availNum = Math.min(totalNum, Math.max(0, Number(bookForm.available) || 0))
        const payload = {
            title: bookForm.title.trim(),
            author: bookForm.author.trim(),
            category: bookForm.category,
            total: totalNum,
            available: availNum,
            description: bookForm.description.trim(),
            coverImage: bookForm.coverImage || '',
        }

        try {
            setFormError('')
            if (editingBookId) {
                await apiRequest(`/api/books/${editingBookId}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload),
                })
            } else {
                await apiRequest('/api/books', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                })
                setCurrentPage(1)
            }
            await refreshBooksAndCategories()
            setBookModalOpen(false)
        } catch (err) {
            setFormError(err.message)
        }
    }

    const openAddCategory = () => {
        setEditingCategoryId(null)
        setFormError('')
        setCategoryForm({ name: '', description: '' })
        setCategoryModalOpen(true)
    }

    const openEditCategory = (cat) => {
        setEditingCategoryId(cat.id)
        setFormError('')
        setCategoryForm({ name: cat.name, description: cat.description })
        setCategoryModalOpen(true)
    }

    const handleCategorySubmit = async (e) => {
        e.preventDefault()
        if (!categoryForm.name.trim()) return

        const payload = {
            name: categoryForm.name.trim(),
            description: categoryForm.description.trim() || 'تصنيف جديد في المكتبة',
        }

        try {
            setFormError('')
            if (editingCategoryId) {
                await apiRequest(`/api/books/categories/${editingCategoryId}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload),
                })
            } else {
                await apiRequest('/api/books/categories', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                })
            }
            await refreshBooksAndCategories()
            setCategoryModalOpen(false)
        } catch (err) {
            setFormError(err.message)
        }
    }

    const handleDeleteCategory = (cat) => {
        if (cat.count > 0) {
            setDeleteWarningCat(cat)
            return
        }
        setDeleteConfirmCat(cat)
    }

    const handleConfirmDeleteCategory = async () => {
        if (!deleteConfirmCat) return
        try {
            await apiRequest(`/api/books/categories/${deleteConfirmCat.id}`, { method: 'DELETE' })
            await refreshBooksAndCategories()
            setDeleteConfirmCat(null)
        } catch {
            setDeleteWarningCat(deleteConfirmCat)
            setDeleteConfirmCat(null)
        }
    }

    const handleConfirmDeleteBook = async () => {
        if (!deleteBookTarget) return
        try {
            await apiRequest(`/api/books/${deleteBookTarget.id}`, { method: 'DELETE' })
            await refreshBooksAndCategories()
            setDeleteBookTarget(null)
        } catch {
            setDeleteBookTarget(null)
        }
    }

    return (
        <div className="p-6 lg:p-10 flex flex-col gap-6 max-w-7xl mx-auto w-full">
            {/* Header with Breadcrumb & Actions */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
                <div className="flex flex-col gap-1 text-right">
                    <div className="flex items-center gap-1.5 text-[#414848] text-[11px] font-medium">
                        <button
                            type="button"
                            onClick={onNavigateHome}
                            className="hover:text-[#073434] cursor-pointer transition-colors"
                        >
                            الرئيسية
                        </button>
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span className="text-[#073434] text-[13px] font-medium">
                            إدارة الكتب والتصنيفات
                        </span>
                    </div>
                    <h1 className="text-[28px] sm:text-[32px] leading-snug font-semibold text-[#073434]">
                        إدارة الكتب والتصنيفات
                    </h1>
                    <p className="text-[15px] text-[#414848]">
                        إضافة وتنظيم ومتابعة الكتب والتصنيفات الموجودة في المكتبة
                    </p>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                        type="button"
                        onClick={openAddBook}
                        className="flex items-center gap-1.5 bg-[#234b4a] text-white hover:bg-[#316760] px-6 py-3 rounded-lg shadow-sm transition-all text-[15px] font-semibold cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        <span>إضافة كتاب جديد</span>
                    </button>
                    <button
                        type="button"
                        onClick={openAddCategory}
                        className="flex items-center gap-1.5 bg-white text-[#073434] hover:bg-[#e1f1ec] px-4 py-3 rounded-lg shadow-sm transition-all text-[15px] font-semibold cursor-pointer"
                    >
                        <FolderPlus className="w-4 h-4" />
                        <span>إضافة تصنيف</span>
                    </button>
                </div>
            </div>

            {/* Tabs Navigation */}
            <div className="flex items-center bg-[#dcece7]/60 p-1.5 rounded-xl w-fit">
                <button
                    type="button"
                    onClick={() => setActiveTab('books')}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-[14px] transition-all cursor-pointer ${
                        activeTab === 'books'
                            ? 'bg-white text-[#073434] shadow-sm font-semibold'
                            : 'text-[#414848] hover:text-[#101e1b] hover:bg-[#e1f1ec] font-medium'
                    }`}
                >
                    <BookOpen className="w-4 h-4" />
                    <span>الكتب والمصنفات</span>
                    <span className="bg-[#e1f1ec] text-[#316760] text-[11px] font-medium px-2 py-0.5 rounded-full">
                        {books.length}
                    </span>
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('categories')}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-[14px] transition-all cursor-pointer ${
                        activeTab === 'categories'
                            ? 'bg-white text-[#073434] shadow-sm font-semibold'
                            : 'text-[#414848] hover:text-[#101e1b] hover:bg-[#e1f1ec] font-medium'
                    }`}
                >
                    <Layers className="w-4 h-4" />
                    <span>تصنيفات المكتبة</span>
                    <span className="bg-[#d6e6e1]/70 text-[#414848] text-[11px] font-medium px-2 py-0.5 rounded-full">
                        {categories.length}
                    </span>
                </button>
            </div>

            {/* TAB 1: Books */}
            {activeTab === 'books' ? (
                <div className="flex flex-col gap-4">
                    {/* Search & Filters */}
                    <div className="bg-white p-4 rounded-xl shadow-[0_1px_6px_rgba(0,0,0,0.03)] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                        <div className="relative flex-1">
                            <Search className="w-5 h-5 text-[#717978] absolute right-4 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value)
                                    setCurrentPage(1)
                                }}
                                placeholder="ابحث عن كتاب أو مؤلف..."
                                className="w-full h-12 pr-11 pl-4 bg-[#e7f7f2] rounded-lg text-[#101e1b] text-[14px] focus:bg-white focus:ring-2 focus:ring-[#234b4a] outline-none transition-all placeholder:text-[#414848]/70"
                            />
                        </div>

                        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
                            <div className="relative w-full sm:w-56">
                                <SlidersHorizontal className="w-4 h-4 text-[#717978] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <select
                                    value={categoryFilter}
                                    onChange={(e) => {
                                        setCategoryFilter(e.target.value)
                                        setCurrentPage(1)
                                    }}
                                    className="w-full h-12 pr-10 pl-4 bg-[#e7f7f2] rounded-lg text-[#101e1b] text-[13px] focus:ring-2 focus:ring-[#234b4a] outline-none cursor-pointer"
                                >
                                    <option value="all">كل التصنيفات</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.name}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="relative w-full sm:w-48">
                                <Filter className="w-4 h-4 text-[#717978] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <select
                                    value={statusFilter}
                                    onChange={(e) => {
                                        setStatusFilter(e.target.value)
                                        setCurrentPage(1)
                                    }}
                                    className="w-full h-12 pr-10 pl-4 bg-[#e7f7f2] rounded-lg text-[#101e1b] text-[13px] focus:ring-2 focus:ring-[#234b4a] outline-none cursor-pointer"
                                >
                                    <option value="all">كل الحالات</option>
                                    <option value="متاح">متاح</option>
                                    <option value="متاح (نسخ محدودة)">نسخ محدودة</option>
                                    <option value="غير متاح">مستعار بالكامل</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Books Table */}
                    <div className="bg-white rounded-xl shadow-[0_1px_6px_rgba(0,0,0,0.04)] overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-right border-collapse">
                                <thead>
                                    <tr className="bg-[#dcece7]/40 text-[#414848] text-[13px] font-medium">
                                        <th className="py-4 px-6">الكتاب والمؤلف</th>
                                        <th className="py-4 px-4">التصنيف</th>
                                        <th className="py-4 px-4 text-center">النسخ الكلية</th>
                                        <th className="py-4 px-4 text-center">المتاحة</th>
                                        <th className="py-4 px-4 text-center">حالة التوفر</th>
                                        <th className="py-4 px-6 text-left">الإجراءات</th>
                                    </tr>
                                </thead>
                                <tbody className="text-[14px] divide-y divide-[#dcece7]/40">
                                    {paginatedBooks.map((book) => {
                                        const status = getBookStatus(book.available)
                                        return (
                                            <tr
                                                key={book.id}
                                                className="hover:bg-[#e7f7f2]/50 transition-colors group"
                                            >
                                                <td className="py-4 px-6">
                                                    <div className="flex items-center gap-3.5">
                                                        {book.coverImage ? (
                                                            <img
                                                                src={book.coverImage}
                                                                alt={book.title}
                                                                className="w-11 h-14 rounded-lg shadow-sm object-cover shrink-0 border border-[#dcece7]"
                                                            />
                                                        ) : (
                                                            <div
                                                                className={`w-11 h-14 rounded-lg shadow-sm ${book.coverBg} text-white flex items-center justify-center p-1 text-[9px] font-bold text-center leading-tight shrink-0`}
                                                            >
                                                                {book.title.split(' ').slice(0, 2).join(' ')}
                                                            </div>
                                                        )}
                                                        <div className="flex flex-col">
                                                            <span className="text-[15px] font-semibold text-[#101e1b] group-hover:text-[#073434] transition-colors">
                                                                {book.title}
                                                            </span>
                                                            <span className="text-[13px] text-[#414848]">
                                                                {book.author}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-4">
                                                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#b3ebe1]/70 text-[#366c65] text-[11px] font-medium">
                                                        {book.category}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-4 text-center font-medium text-[#101e1b]">
                                                    {book.total}
                                                </td>
                                                <td
                                                    className={`py-4 px-4 text-center font-semibold ${
                                                        book.available === 0
                                                            ? 'text-[#ba1a1a]'
                                                            : book.available <= 3
                                                                ? 'text-amber-700'
                                                                : 'text-[#073434]'
                                                    }`}
                                                >
                                                    {book.available}
                                                </td>
                                                <td className="py-4 px-4 text-center">
                                                    {status === 'متاح' && (
                                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e1f1ec] text-[#316760] text-[11px] font-medium">
                                                            <span className="w-2 h-2 rounded-full bg-[#316760]" />
                                                            متاح
                                                        </span>
                                                    )}
                                                    {status === 'متاح (نسخ محدودة)' && (
                                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-[11px] font-medium">
                                                            <span className="w-2 h-2 rounded-full bg-amber-600" />
                                                            متاح (نسخ محدودة)
                                                        </span>
                                                    )}
                                                    {status === 'غير متاح' && (
                                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ffdad6]/60 text-[#ba1a1a] text-[11px] font-medium">
                                                            <span className="w-2 h-2 rounded-full bg-[#ba1a1a]" />
                                                            مستعار بالكامل
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-4 px-6 text-left">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => setDetailBook(book)}
                                                            className="p-2 text-[#414848] hover:text-[#073434] hover:bg-[#e1f1ec] rounded-lg transition-colors cursor-pointer"
                                                            title="عرض التفاصيل"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditBook(book)}
                                                            className="p-2 text-[#414848] hover:text-[#316760] hover:bg-[#e1f1ec] rounded-lg transition-colors cursor-pointer"
                                                            title="تعديل"
                                                        >
                                                            <Edit className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteBookTarget(book)}
                                                            className="p-2 text-[#414848] hover:text-[#ba1a1a] hover:bg-[#ffdad6] rounded-lg transition-colors cursor-pointer"
                                                            title="حذف"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                    {paginatedBooks.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="py-10 text-center text-[#414848] text-sm">
                                                لا توجد كتب مطابقة للبحث أو الفلتر المحدد.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="p-4 bg-[#dcece7]/20 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#414848]">
                            <span>
                                {filteredBooks.length === 0 ? (
                                    'لا توجد نتائج'
                                ) : (
                                    <>
                                        عرض{' '}
                                        <strong className="text-[#101e1b]">
                                            {startIndex + 1} -{' '}
                                            {Math.min(startIndex + BOOKS_PER_PAGE, filteredBooks.length)}
                                        </strong>{' '}
                                        من أصل <strong className="text-[#101e1b]">{filteredBooks.length}</strong> كتب
                                    </>
                                )}
                            </span>
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    disabled={safePage === 1}
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    className="w-8 h-8 rounded-lg bg-[#e1f1ec] text-[#414848] hover:bg-[#dcece7] disabled:opacity-50 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                                >
                                    <ChevronRight className="w-4 h-4" />
                                </button>
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                                    <button
                                        key={page}
                                        type="button"
                                        onClick={() => setCurrentPage(page)}
                                        className={`w-8 h-8 rounded-lg text-[11px] font-medium flex items-center justify-center cursor-pointer transition-colors ${
                                            safePage === page
                                                ? 'bg-[#073434] text-white'
                                                : 'bg-[#e1f1ec] text-[#414848] hover:bg-[#dcece7]'
                                        }`}
                                    >
                                        {page}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    disabled={safePage === totalPages}
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    className="w-8 h-8 rounded-lg bg-[#e1f1ec] text-[#414848] hover:bg-[#dcece7] disabled:opacity-50 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                                >
                                    <ChevronLeft className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                /* TAB 2: Categories */
                <div className="flex flex-col gap-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-xl shadow-[0_1px_6px_rgba(0,0,0,0.03)]">
                        <div className="flex flex-col gap-1 text-right">
                            <h2 className="text-[20px] font-medium text-[#073434]">إدارة تصنيفات الكتب</h2>
                            <p className="text-[14px] text-[#414848]">
                                أنشئ ونظم التصنيفات لتسهيل ترتيب الكتب والوصول إليها بدقة وسرعة
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={openAddCategory}
                            className="flex items-center gap-1.5 bg-[#234b4a] text-white hover:bg-[#316760] px-6 py-2.5 rounded-lg shadow-sm transition-all text-[15px] font-semibold self-start sm:self-auto cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            <span>إضافة تصنيف جديد</span>
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {categories.map((cat) => (
                            <div
                                key={cat.id}
                                className="bg-white p-6 rounded-xl shadow-[0_1px_6px_rgba(0,0,0,0.04)] flex flex-col justify-between gap-6"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="w-12 h-12 rounded-xl bg-[#b3ebe1]/70 text-[#366c65] flex items-center justify-center">
                                        <BookOpen className="w-6 h-6" />
                                    </div>
                                    <span className="inline-flex items-center gap-1 text-[#414848] bg-[#e1f1ec] px-2.5 py-1 rounded-full text-[11px] font-medium">
                                        <Link2 className="w-3 h-3" />
                                        مرتبط بالكتب
                                    </span>
                                </div>

                                <div className="flex flex-col text-right gap-1">
                                    <h3 className="text-[15px] font-semibold text-[#101e1b]">{cat.name}</h3>
                                    <span className="text-[13px] text-[#414848]">{cat.description}</span>
                                    <div className="mt-2 text-[#073434] text-[13px] font-semibold">
                                        {cat.count} كتاباً مسجلاً
                                    </div>
                                </div>

                                <div className="pt-3 border-t border-[#e1f1ec] flex items-center justify-between">
                                    <span className="text-[11px] text-[#717978]">تحديث: {cat.updated}</span>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => openEditCategory(cat)}
                                            className="p-2 text-[#414848] hover:text-[#316760] hover:bg-[#e1f1ec] rounded-lg transition-colors cursor-pointer"
                                            title="تعديل التصنيف"
                                        >
                                            <Edit className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteCategory(cat)}
                                            className="p-2 text-[#414848] hover:text-[#ba1a1a] hover:bg-[#ffdad6] rounded-lg transition-colors cursor-pointer"
                                            title="حذف التصنيف"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Modal 1: Add/Edit Book */}
            {bookModalOpen && (
                <div
                    onClick={() => setBookModalOpen(false)}
                    className="fixed inset-0 z-50 bg-[#073434]/40 backdrop-blur-sm flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl flex flex-col gap-5 text-right max-h-[90vh] overflow-y-auto"
                    >
                        <div className="flex items-center justify-between pb-3 border-b border-[#e1f1ec]">
                            <h3 className="text-[20px] font-medium text-[#073434]">
                                {editingBookId ? 'تعديل بيانات الكتاب' : 'إضافة كتاب جديد'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setBookModalOpen(false)}
                                className="p-1.5 rounded-lg text-[#414848] hover:bg-[#e1f1ec] cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleBookSubmit} className="flex flex-col gap-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-[13px] font-medium text-[#101e1b]">
                                        اسم الكتاب <span className="text-[#ba1a1a]">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={bookForm.title}
                                        onChange={(e) =>
                                            setBookForm((prev) => ({ ...prev, title: e.target.value }))
                                        }
                                        placeholder="مثال: مدخل إلى الذكاء الاصطناعي"
                                        className="h-12 px-4 bg-[#e7f7f2] rounded-lg text-[#101e1b] text-[14px] focus:bg-white focus:ring-2 focus:ring-[#234b4a] outline-none"
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-[13px] font-medium text-[#101e1b]">
                                        اسم المؤلف <span className="text-[#ba1a1a]">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={bookForm.author}
                                        onChange={(e) =>
                                            setBookForm((prev) => ({ ...prev, author: e.target.value }))
                                        }
                                        placeholder="مثال: د. إبراهيم الخالدي"
                                        className="h-12 px-4 bg-[#e7f7f2] rounded-lg text-[#101e1b] text-[14px] focus:bg-white focus:ring-2 focus:ring-[#234b4a] outline-none"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-1">
                                <label className="text-[13px] font-medium text-[#101e1b]">
                                    التصنيف <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <select
                                    value={bookForm.category}
                                    onChange={(e) =>
                                        setBookForm((prev) => ({ ...prev, category: e.target.value }))
                                    }
                                    className="h-12 px-4 bg-[#e7f7f2] rounded-lg text-[#101e1b] text-[14px] focus:bg-white focus:ring-2 focus:ring-[#234b4a] outline-none"
                                >
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.name}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1">
                                    <label className="text-[13px] font-medium text-[#101e1b]">
                                        عدد النسخ الكلي <span className="text-[#ba1a1a]">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        required
                                        value={bookForm.total}
                                        onChange={(e) =>
                                            setBookForm((prev) => ({ ...prev, total: e.target.value }))
                                        }
                                        placeholder="مثال: 10"
                                        className="h-12 px-4 bg-[#e7f7f2] rounded-lg text-[#101e1b] text-[14px] focus:bg-white focus:ring-2 focus:ring-[#234b4a] outline-none"
                                    />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="text-[13px] font-medium text-[#101e1b]">
                                        النسخ المتاحة <span className="text-[#ba1a1a]">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        required
                                        value={bookForm.available}
                                        onChange={(e) =>
                                            setBookForm((prev) => ({ ...prev, available: e.target.value }))
                                        }
                                        placeholder="مثال: 10"
                                        className="h-12 px-4 bg-[#e7f7f2] rounded-lg text-[#101e1b] text-[14px] focus:bg-white focus:ring-2 focus:ring-[#234b4a] outline-none"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-1">
                                <label className="text-[13px] font-medium text-[#101e1b]">
                                    وصف مختصر للكتاب
                                </label>
                                <textarea
                                    rows={3}
                                    value={bookForm.description}
                                    onChange={(e) =>
                                        setBookForm((prev) => ({ ...prev, description: e.target.value }))
                                    }
                                    placeholder="ملخص بسيط عن محتويات الكتاب وموضوعه الأساسي..."
                                    className="p-3 bg-[#e7f7f2] rounded-lg text-[#101e1b] text-[14px] focus:bg-white focus:ring-2 focus:ring-[#234b4a] outline-none resize-none"
                                />
                            </div>

                            <div className="flex flex-col gap-1">
                                <label className="text-[13px] font-medium text-[#101e1b]">غلاف الكتاب</label>
                                <label className="min-h-24 p-3 rounded-lg bg-[#e7f7f2] border border-dashed border-[#316760]/40 flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:bg-[#e1f1ec] transition-colors">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleCoverFileChange}
                                        className="hidden"
                                    />
                                    {bookForm.coverImage ? (
                                        <div className="flex items-center gap-3 w-full justify-between px-2">
                                            <div className="flex items-center gap-3">
                                                <img
                                                    src={bookForm.coverImage}
                                                    alt="معاينة الغلاف"
                                                    className="w-12 h-16 rounded-md object-cover shadow-sm border border-[#dcece7]"
                                                />
                                                <div className="flex flex-col text-right">
                                                    <span className="text-[12px] text-[#073434] font-semibold">
                                                        تم اختيار صورة الغلاف
                                                    </span>
                                                    <span className="text-[11px] text-[#414848]">
                                                        اضغط لتغيير الصورة
                                                    </span>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.preventDefault()
                                                    setBookForm((prev) => ({ ...prev, coverImage: '' }))
                                                }}
                                                className="px-2.5 py-1 rounded-md bg-white text-[#ba1a1a] text-[11px] font-medium hover:bg-[#ffdad6] cursor-pointer"
                                            >
                                                إزالة
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <CloudUpload className="w-6 h-6 text-[#316760]" />
                                            <span className="text-[11px] text-[#073434] font-semibold">
                                                اضغط لاختيار صورة الغلاف
                                            </span>
                                            <span className="text-[12px] text-[#717978]">
                                                ملفات صور بحد أقصى ٢ ميجابايت
                                            </span>
                                        </>
                                    )}
                                </label>
                                {coverError && (
                                    <p className="text-xs text-[#ba1a1a] mt-1">{coverError}</p>
                                )}
                            </div>

                            {formError && (
                                <p className="text-xs text-[#ba1a1a] bg-[#ffdad6] px-3 py-2 rounded-lg">
                                    {formError}
                                </p>
                            )}

                            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e1f1ec]">
                                <button
                                    type="button"
                                    onClick={() => setBookModalOpen(false)}
                                    className="px-5 py-2.5 rounded-lg bg-[#e1f1ec] text-[#101e1b] hover:bg-[#dcece7] text-[13px] font-medium cursor-pointer"
                                >
                                    إلغاء
                                </button>
                                <button
                                    type="submit"
                                    className="px-7 py-2.5 rounded-lg bg-[#234b4a] text-white hover:bg-[#316760] shadow-sm text-[14px] font-semibold cursor-pointer"
                                >
                                    حفظ الكتاب
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal 2: Add/Edit Category */}
            {categoryModalOpen && (
                <div
                    onClick={() => setCategoryModalOpen(false)}
                    className="fixed inset-0 z-50 bg-[#073434]/40 backdrop-blur-sm flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-xl max-w-lg w-full p-6 sm:p-8 shadow-2xl flex flex-col gap-5 text-right"
                    >
                        <div className="flex items-center justify-between pb-3 border-b border-[#e1f1ec]">
                            <h3 className="text-[20px] font-medium text-[#073434]">
                                {editingCategoryId ? 'تعديل التصنيف' : 'إضافة تصنيف جديد'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setCategoryModalOpen(false)}
                                className="p-1.5 rounded-lg text-[#414848] hover:bg-[#e1f1ec] cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleCategorySubmit} className="flex flex-col gap-4">
                            <div className="flex flex-col gap-1">
                                <label className="text-[13px] font-medium text-[#101e1b]">
                                    اسم التصنيف <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={categoryForm.name}
                                    onChange={(e) =>
                                        setCategoryForm((prev) => ({ ...prev, name: e.target.value }))
                                    }
                                    placeholder="مثال: الذكاء الاصطناعي وعلوم البيانات"
                                    className="h-12 px-4 bg-[#e7f7f2] rounded-lg text-[#101e1b] text-[14px] focus:bg-white focus:ring-2 focus:ring-[#234b4a] outline-none"
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <label className="text-[13px] font-medium text-[#101e1b]">
                                    وصف التصنيف (اختياري)
                                </label>
                                <textarea
                                    rows={3}
                                    value={categoryForm.description}
                                    onChange={(e) =>
                                        setCategoryForm((prev) => ({ ...prev, description: e.target.value }))
                                    }
                                    placeholder="وصف موجز للمجالات والكتب المندرجة تحته..."
                                    className="p-3 bg-[#e7f7f2] rounded-lg text-[#101e1b] text-[14px] focus:bg-white focus:ring-2 focus:ring-[#234b4a] outline-none resize-none"
                                />
                            </div>
                            {formError && (
                                <p className="text-xs text-[#ba1a1a] bg-[#ffdad6] px-3 py-2 rounded-lg">
                                    {formError}
                                </p>
                            )}
                            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e1f1ec]">
                                <button
                                    type="button"
                                    onClick={() => setCategoryModalOpen(false)}
                                    className="px-5 py-2.5 rounded-lg bg-[#e1f1ec] text-[#101e1b] hover:bg-[#dcece7] text-[13px] font-medium cursor-pointer"
                                >
                                    إلغاء
                                </button>
                                <button
                                    type="submit"
                                    className="px-7 py-2.5 rounded-lg bg-[#234b4a] text-white hover:bg-[#316760] shadow-sm text-[14px] font-semibold cursor-pointer"
                                >
                                    حفظ التصنيف
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal 3: Delete Category Warning */}
            {deleteWarningCat && (
                <div
                    onClick={() => setDeleteWarningCat(null)}
                    className="fixed inset-0 z-50 bg-[#073434]/40 backdrop-blur-sm flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-xl max-w-md w-full p-6 sm:p-8 shadow-2xl flex flex-col items-center text-center gap-4"
                    >
                        <div className="w-14 h-14 rounded-full bg-[#ffdad6] flex items-center justify-center text-[#ba1a1a]">
                            <AlertTriangle className="w-7 h-7" />
                        </div>
                        <h3 className="text-[20px] font-medium text-[#101e1b]">تعذر حذف التصنيف</h3>
                        <p className="text-[14px] text-[#414848]">
                            لا يمكن حذف تصنيف &quot;{deleteWarningCat.name}&quot; لأنه مرتبط حالياً بـ (
                            {deleteWarningCat.count}) كتاباً مسجلاً في الفهرس. يرجى إعادة تعيين تصنيف الكتب
                            التابعة أولاً.
                        </p>
                        <button
                            type="button"
                            onClick={() => setDeleteWarningCat(null)}
                            className="w-full py-2.5 rounded-lg bg-[#234b4a] text-white hover:bg-[#316760] text-[14px] font-semibold cursor-pointer"
                        >
                            فهمت ذلك
                        </button>
                    </div>
                </div>
            )}

            {/* Modal 3B: Confirm Delete Empty Category Warning */}
            {deleteConfirmCat && (
                <div
                    onClick={() => setDeleteConfirmCat(null)}
                    className="fixed inset-0 z-50 bg-[#073434]/40 backdrop-blur-sm flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-xl max-w-md w-full p-6 sm:p-8 shadow-2xl flex flex-col items-center text-center gap-4"
                    >
                        <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center text-amber-700">
                            <AlertTriangle className="w-7 h-7" />
                        </div>
                        <h3 className="text-[20px] font-medium text-[#101e1b]">تحذير قبل حذف التصنيف</h3>
                        <p className="text-[14px] text-[#414848]">
                            هل أنت متأكد من رغبتك في حذف تصنيف{' '}
                            <strong className="text-[#101e1b]">&quot;{deleteConfirmCat.name}&quot;</strong> نهائياً؟
                        </p>
                        <div className="flex items-center gap-2.5 w-full pt-2">
                            <button
                                type="button"
                                onClick={() => setDeleteConfirmCat(null)}
                                className="flex-1 py-2.5 rounded-lg bg-[#e1f1ec] text-[#101e1b] hover:bg-[#dcece7] text-[13px] font-medium cursor-pointer"
                            >
                                إلغاء
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDeleteCategory}
                                className="flex-1 py-2.5 rounded-lg bg-[#ba1a1a] text-white hover:opacity-90 text-[13px] font-semibold cursor-pointer"
                            >
                                تأكيد الحذف
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal 4: Book Details */}
            {detailBook && (
                <div
                    onClick={() => setDetailBook(null)}
                    className="fixed inset-0 z-50 bg-[#073434]/40 backdrop-blur-sm flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-xl max-w-md w-full p-6 sm:p-8 shadow-2xl flex flex-col gap-4 text-right"
                    >
                        <div className="flex items-center justify-between pb-3 border-b border-[#e1f1ec]">
                            <h3 className="text-[20px] font-medium text-[#073434]">تفاصيل المصنّف</h3>
                            <button
                                type="button"
                                onClick={() => setDetailBook(null)}
                                className="p-1 rounded-lg text-[#414848] hover:bg-[#e1f1ec] cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="flex flex-col gap-2 text-[14px] text-[#101e1b]">
                            <div className="flex justify-between py-1.5 border-b border-[#e1f1ec]/60">
                                <span className="text-[#414848] font-medium">عنوان الكتاب:</span>
                                <span className="font-semibold text-[#073434]">{detailBook.title}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-[#e1f1ec]/60">
                                <span className="text-[#414848] font-medium">اسم المؤلف:</span>
                                <span>{detailBook.author}</span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-[#e1f1ec]/60">
                                <span className="text-[#414848] font-medium">التصنيف:</span>
                                <span className="px-2.5 py-0.5 rounded-full bg-[#b3ebe1] text-[#366c65] text-xs">
                                    {detailBook.category}
                                </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-[#e1f1ec]/60">
                                <span className="text-[#414848] font-medium">إجمالي النسخ:</span>
                                <span>{detailBook.total} نسخ</span>
                            </div>
                            <div className="flex justify-between py-1.5">
                                <span className="text-[#414848] font-medium">النسخ المتوفرة حالياً:</span>
                                <span className="text-[#073434] font-bold">{detailBook.available} نسخ متاحة</span>
                            </div>
                        </div>
                        <div className="pt-3 border-t border-[#e1f1ec] flex justify-end">
                            <button
                                type="button"
                                onClick={() => setDetailBook(null)}
                                className="px-6 py-2 rounded-lg bg-[#e1f1ec] text-[#101e1b] text-[13px] font-medium cursor-pointer"
                            >
                                إغلاق
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal 5: Delete Book Confirmation */}
            {deleteBookTarget && (
                <div
                    onClick={() => setDeleteBookTarget(null)}
                    className="fixed inset-0 z-50 bg-[#073434]/40 backdrop-blur-sm flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-xl max-w-md w-full p-6 sm:p-8 shadow-2xl flex flex-col items-center text-center gap-4"
                    >
                        <div className="w-14 h-14 rounded-full bg-[#ffdad6] flex items-center justify-center text-[#ba1a1a]">
                            <AlertTriangle className="w-7 h-7" />
                        </div>
                        <h3 className="text-[20px] font-medium text-[#101e1b]">تأكيد حذف الكتاب</h3>
                        <p className="text-[14px] text-[#414848]">
                            هل أنت متأكد من رغبتك في حذف كتاب{' '}
                            <strong className="text-[#101e1b]">&quot;{deleteBookTarget.title}&quot;</strong> نهائياً
                            من المكتبة؟
                        </p>
                        <div className="flex items-center gap-2.5 w-full pt-2">
                            <button
                                type="button"
                                onClick={() => setDeleteBookTarget(null)}
                                className="flex-1 py-2.5 rounded-lg bg-[#e1f1ec] text-[#101e1b] hover:bg-[#dcece7] text-[13px] font-medium cursor-pointer"
                            >
                                إلغاء
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDeleteBook}
                                className="flex-1 py-2.5 rounded-lg bg-[#ba1a1a] text-white hover:opacity-90 text-[13px] font-semibold cursor-pointer"
                            >
                                تأكيد الحذف
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
