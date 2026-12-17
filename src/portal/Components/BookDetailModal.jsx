import { useState } from 'react'
import {
    AlertCircle,
    ArrowRight,
    Bookmark,
    BookOpen,
    CheckCircle2,
    Heart,
    Share2,
} from 'lucide-react'

export default function BookDetailModal({
    book,
    hasOverdue = false,
    isFavorite = false,
    onToggleFavorite,
    onClose,
    onBorrow,
    onReserve,
    onShare,
}) {
    const [activeTab, setActiveTab] = useState('overview')

    if (!book) return null

    const isAvailable = book.status !== 'قائمة الانتظار' && book.copies > 0
    const isbnValue =
        book.isbn || `978-977-01-${String(book.id || 2201).padStart(4, '0')}-5`

    const handleShareClick = () => {
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(window.location.href).catch(() => {})
        }
        onShare?.(book)
    }

    return (
        <main
            dir="rtl"
            className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 pt-8 pb-24 flex flex-col gap-8"
        >
            {/* رابط العودة */}
            <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-2 self-start text-[14px] font-medium text-[#263431] hover:text-[#234B4A] cursor-pointer transition-colors"
            >
                <ArrowRight className="w-[18px] h-[18px]" />
                <span>العودة إلى استكشاف الكتب</span>
            </button>

            {/* القسم الأول: بطاقة تفاصيل الكتاب */}
            <section className="w-full bg-white border border-[#E3E9E5] rounded-xl shadow-[0_1px_2px_rgba(35,75,74,0.05)] p-6 sm:p-8 flex flex-col md:flex-row gap-8 items-start">
                {/* غلاف الكتاب */}
                <div className="w-full md:w-[248px] h-[340px] md:h-[371px] bg-[#F5F7F5] border border-[#E3E9E5] rounded-xl shadow-[0_1px_2px_rgba(35,75,74,0.05)] overflow-hidden flex items-center justify-center shrink-0">
                    {book.coverImage ? (
                        <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        <div
                            className={`w-full h-full ${book.coverBg || 'bg-[#234B4A]'} text-white p-6 flex flex-col justify-between`}
                        >
                            <span className="text-[11px] bg-white/15 px-2.5 py-1 rounded-md self-start">
                                {book.category}
                            </span>
                            <h3 className="text-lg font-bold text-center leading-relaxed">
                                {book.title}
                            </h3>
                            <span className="text-xs text-white/80 text-center border-t border-white/15 pt-3">
                                {book.author}
                            </span>
                        </div>
                    )}
                </div>

                {/* المعلومات والإجراءات */}
                <div className="flex-1 min-w-0 w-full flex flex-col gap-6">
                    {/* الشارات والعنوان والمؤلف */}
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            {book.status === 'متاح' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#E3F2EA] text-[#1F6B4A] text-[12px] font-medium">
                                    <span>متاح للاستعارة</span>
                                    <CheckCircle2 className="w-[15px] h-[15px]" />
                                </span>
                            )}
                            {book.status === 'نسخ محدودة' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FBF1DC] text-[#8A5A12] text-[12px] font-medium">
                                    <span>نسخ محدودة</span>
                                </span>
                            )}
                            {book.status === 'قائمة الانتظار' && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#DCEAE5] text-[#234B4A] text-[12px] font-medium">
                                    <span>قائمة الانتظار</span>
                                </span>
                            )}
                            <span className="inline-flex items-center px-3 py-1 rounded-lg bg-[#DCEAE5] text-[#263431] text-[12px] font-medium">
                                {book.category}
                            </span>
                        </div>

                        <h1 className="text-[24px] sm:text-[28px] leading-[42px] font-semibold text-[#263431]">
                            {book.title}
                        </h1>
                        <p className="text-[16px] leading-[26px] font-medium text-[#687773]">
                            {book.author}
                        </p>
                    </div>

                    {/* صندوق التنبيه / حالة الاستعارة */}
                    {hasOverdue ? (
                        <div className="p-4 rounded-xl bg-[#F9E6E4] border border-[#A33A3A]/30 text-[#A33A3A] text-[14px] flex items-start gap-2.5">
                            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                            <span>
                                عضويتك موقوفة مؤقتاً لوجود كتاب متأخر — يرجى مراجعة مسؤول المكتبة لتسوية الغرامة أولاً.
                            </span>
                        </div>
                    ) : (
                        <div className="p-4 rounded-xl bg-[#DCEAE5]/60 border border-[#356B64]/25 flex flex-col gap-1">
                            <p className="text-[14px] font-medium text-[#263431]">
                                {isAvailable
                                    ? 'متاح لطلب الاستعارة — مدة الإعارة الافتراضية 14 يوماً'
                                    : 'جميع النسخ مستعارة حالياً — يمكنك الانضمام لقائمة الانتظار'}
                            </p>
                            <p className="text-[14px] text-[#263431]">
                                {isAvailable
                                    ? 'تُراجع طلبات الاستعارة من قِبل مسؤول المكتبة، أو يمكنك حجز نسخة للاستلام المباشر.'
                                    : 'سيتم إشعارك فور توفر نسخة جديدة من هذا الكتاب في المكتبة.'}
                            </p>
                        </div>
                    )}

                    {/* أزرار الإجراءات */}
                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={handleShareClick}
                            title="مشاركة الكتاب"
                            className="w-12 h-12 rounded-[10px] border border-[#E3E9E5] bg-white hover:bg-[#F5F7F5] text-[#263431] flex items-center justify-center cursor-pointer transition-colors"
                        >
                            <Share2 className="w-5 h-5" />
                        </button>

                        {onToggleFavorite && (
                            <button
                                type="button"
                                onClick={() => onToggleFavorite(book)}
                                title={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                                className={`w-12 h-12 rounded-[10px] border flex items-center justify-center cursor-pointer transition-colors ${
                                    isFavorite
                                        ? 'border-[#A33A3A]/30 bg-[#F9E6E4] text-[#A33A3A]'
                                        : 'border-[#E3E9E5] bg-white hover:bg-[#F5F7F5] text-[#263431]'
                                }`}
                            >
                                <Heart className={`w-5 h-5 ${isFavorite ? 'fill-[#A33A3A]' : ''}`} />
                            </button>
                        )}

                        {isAvailable && (
                            <button
                                type="button"
                                disabled={hasOverdue}
                                onClick={() => onReserve(book)}
                                className="h-12 px-4 rounded-[10px] border border-[#E3E9E5] bg-white hover:bg-[#F5F7F5] disabled:opacity-50 text-[#263431] text-[14px] font-medium inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
                            >
                                <span>حجز للاستلام</span>
                                <Bookmark className="w-5 h-5" />
                            </button>
                        )}

                        {isAvailable ? (
                            <button
                                type="button"
                                disabled={hasOverdue}
                                onClick={() => onBorrow(book)}
                                className="h-12 px-6 rounded-[10px] bg-[#234B4A] hover:bg-[#1B3B3A] disabled:opacity-50 text-white text-[14px] font-medium inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
                            >
                                <span>طلب استعارة</span>
                                <BookOpen className="w-5 h-5" />
                            </button>
                        ) : (
                            <button
                                type="button"
                                disabled={hasOverdue}
                                onClick={() => onReserve(book)}
                                className="h-12 px-6 rounded-[10px] bg-[#234B4A] hover:bg-[#1B3B3A] disabled:opacity-50 text-white text-[14px] font-medium inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
                            >
                                <span>حجز في قائمة الانتظار</span>
                                <Bookmark className="w-5 h-5" />
                            </button>
                        )}
                    </div>

                    {/* البيانات الوصفية الأربعة */}
                    <div className="pt-4 border-t border-[#E3E9E5] grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="flex flex-col gap-0.5">
                            <span className="text-[12px] text-[#687773]">التصنيف</span>
                            <span className="text-[14px] font-medium text-[#263431]">
                                {book.category}
                            </span>
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <span className="text-[12px] text-[#687773]">اللغة</span>
                            <span className="text-[14px] font-medium text-[#263431]">
                                {book.language || 'العربية'}
                            </span>
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <span className="text-[12px] text-[#687773]">النسخ المتاحة</span>
                            <span className="text-[14px] font-medium text-[#263431]">
                                {book.copies ?? 0} نسخ
                            </span>
                        </div>
                        <div className="flex flex-col gap-0.5">
                            <span className="text-[12px] text-[#687773]">الرقم المعياري</span>
                            <span
                                dir="ltr"
                                className="text-[14px] font-medium text-[#263431] text-right"
                            >
                                {isbnValue}
                            </span>
                        </div>
                    </div>
                </div>
            </section>

            {/* القسم الثاني: التبويبات الوصفية */}
            <section className="w-full bg-white border border-[#E3E9E5] rounded-xl shadow-[0_1px_2px_rgba(35,75,74,0.05)] p-6 flex flex-col gap-4">
                <div
                    role="tablist"
                    className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#E3E9E5]"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'overview'}
                        onClick={() => setActiveTab('overview')}
                        className={`px-4 py-2 rounded-[10px] text-[14px] font-medium transition-colors cursor-pointer ${
                            activeTab === 'overview'
                                ? 'bg-[#DCEAE5] text-[#263431]'
                                : 'text-[#687773] hover:text-[#263431] hover:bg-[#F5F7F5]'
                        }`}
                    >
                        نبذة عن الكتاب
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'publishing'}
                        onClick={() => setActiveTab('publishing')}
                        className={`px-4 py-2 rounded-[10px] text-[14px] font-medium transition-colors cursor-pointer ${
                            activeTab === 'publishing'
                                ? 'bg-[#DCEAE5] text-[#263431]'
                                : 'text-[#687773] hover:text-[#263431] hover:bg-[#F5F7F5]'
                        }`}
                    >
                        تفاصيل النشر
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'copies'}
                        onClick={() => setActiveTab('copies')}
                        className={`px-4 py-2 rounded-[10px] text-[14px] font-medium transition-colors cursor-pointer ${
                            activeTab === 'copies'
                                ? 'bg-[#DCEAE5] text-[#263431]'
                                : 'text-[#687773] hover:text-[#263431] hover:bg-[#F5F7F5]'
                        }`}
                    >
                        حالة النسخ
                    </button>
                </div>

                {activeTab === 'overview' && (
                    <div className="max-w-[680px]">
                        <p className="text-[15px] leading-[27px] text-[#263431]">
                            {book.description ||
                                'مرجع أكاديمي معتمد ضمن مقتنيات المكتبة المركزية، متاح للباحثين والطلاب للاطلاع والاستعارة وفق لوائح المكتبة.'}
                        </p>
                    </div>
                )}

                {activeTab === 'publishing' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[14px]">
                        <div className="p-3 rounded-lg bg-[#F5F7F5]">
                            <span className="text-[12px] text-[#687773] block">المؤلف</span>
                            <span className="font-medium text-[#263431]">{book.author}</span>
                        </div>
                        <div className="p-3 rounded-lg bg-[#F5F7F5]">
                            <span className="text-[12px] text-[#687773] block">عدد الصفحات</span>
                            <span className="font-medium text-[#263431]">
                                {book.pages ? `${book.pages} صفحة` : 'غير محدد'}
                            </span>
                        </div>
                        <div className="p-3 rounded-lg bg-[#F5F7F5]">
                            <span className="text-[12px] text-[#687773] block">الرقم المعياري (ISBN)</span>
                            <span dir="ltr" className="font-medium text-[#263431] inline-block">
                                {isbnValue}
                            </span>
                        </div>
                    </div>
                )}

                {activeTab === 'copies' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[14px]">
                        <div className="p-3 rounded-lg bg-[#F5F7F5]">
                            <span className="text-[12px] text-[#687773] block">الحالة الحالية</span>
                            <span className="font-medium text-[#263431]">{book.status}</span>
                        </div>
                        <div className="p-3 rounded-lg bg-[#F5F7F5]">
                            <span className="text-[12px] text-[#687773] block">النسخ المتوفرة</span>
                            <span className="font-medium text-[#263431]">
                                {book.copies ?? 0} نسخ
                            </span>
                        </div>
                        <div className="p-3 rounded-lg bg-[#F5F7F5]">
                            <span className="text-[12px] text-[#687773] block">موقع الاستلام</span>
                            <span className="font-medium text-[#263431]">
                                المكتبة المركزية — قسم {book.category}
                            </span>
                        </div>
                    </div>
                )}
            </section>
        </main>
    )
}
