import { AlertCircle, Bookmark, BookOpen, Calendar, CheckCircle2, FileText, Globe, Layers, X } from 'lucide-react'

export default function BookDetailModal({ book, hasOverdue = false, onClose, onBorrow, onReserve }) {
    if (!book) return null

    const isAvailable = book.status !== 'قائمة الانتظار' && book.copies > 0

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-[#234B4A]/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
            <div
                dir="rtl"
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-2xl bg-white rounded-2xl border border-[#E3E9E5] shadow-2xl overflow-y-auto max-h-[90vh]"
            >
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-4 left-4 w-9 h-9 rounded-lg bg-[#F5F7F5] hover:bg-[#DCEAE5] text-[#263431] flex items-center justify-center cursor-pointer transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>

                <div className="p-6 sm:p-8 flex flex-col sm:flex-row gap-6">
                    {/* غلاف الكتاب */}
                    {book.coverImage ? (
                        <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-36 sm:w-44 h-56 sm:h-64 rounded-xl object-cover shrink-0 mx-auto sm:mx-0 shadow-md border border-[#E3E9E5]"
                        />
                    ) : (
                        <div
                            className={`w-36 sm:w-44 h-56 sm:h-64 rounded-xl ${book.coverBg} text-white p-4 flex flex-col justify-between shrink-0 mx-auto sm:mx-0 shadow-md`}
                        >
                            <span className="text-[10px] bg-white/15 px-2 py-0.5 rounded self-start">
                                {book.category}
                            </span>
                            <h3 className="text-sm font-bold text-center leading-relaxed">{book.title}</h3>
                            <span className="text-[11px] text-white/75 text-center border-t border-white/15 pt-2">
                                {book.author}
                            </span>
                        </div>
                    )}

                    {/* تفاصيل الكتاب */}
                    <div className="flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center gap-2">
                                {book.status === 'متاح' && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#E3F2EA] text-[#1F6B4A] text-xs font-medium">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        متاح للاستعارة ({book.copies} نسخ)
                                    </span>
                                )}
                                {book.status === 'نسخ محدودة' && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#FBF1DC] text-[#8A5A12] text-xs font-medium">
                                        نسخ محدودة ({book.copies} متبقية)
                                    </span>
                                )}
                                {book.status === 'قائمة الانتظار' && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#DCEAE5] text-[#234B4A] text-xs font-medium">
                                        قائمة الانتظار (مستعار حالياً)
                                    </span>
                                )}
                            </div>

                            <div>
                                <h2 className="text-xl sm:text-2xl font-bold text-[#263431]">
                                    {book.title}
                                </h2>
                                <p className="text-sm text-[#687773] mt-0.5">{book.author}</p>
                            </div>

                            <p className="text-sm text-[#414848] leading-relaxed">{book.description}</p>

                            <div className="grid grid-cols-3 gap-2 pt-2">
                                <div className="bg-[#F5F7F5] rounded-xl p-2.5 text-center">
                                    <Layers className="w-4 h-4 text-[#234B4A] mx-auto mb-1" />
                                    <p className="text-[11px] text-[#687773]">التصنيف</p>
                                    <p className="text-xs font-semibold text-[#263431]">{book.category}</p>
                                </div>
                                <div className="bg-[#F5F7F5] rounded-xl p-2.5 text-center">
                                    <Globe className="w-4 h-4 text-[#234B4A] mx-auto mb-1" />
                                    <p className="text-[11px] text-[#687773]">اللغة</p>
                                    <p className="text-xs font-semibold text-[#263431]">{book.language}</p>
                                </div>
                                <div className="bg-[#F5F7F5] rounded-xl p-2.5 text-center">
                                    <FileText className="w-4 h-4 text-[#234B4A] mx-auto mb-1" />
                                    <p className="text-[11px] text-[#687773]">الصفحات</p>
                                    <p className="text-xs font-semibold text-[#263431]">{book.pages} ص</p>
                                </div>
                            </div>
                        </div>

                        {hasOverdue && (
                            <div className="p-3 rounded-xl bg-[#F9E6E4] border border-[#A33A3A]/30 text-[#A33A3A] text-xs flex items-start gap-2">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>
                                    حسابك موقوف مؤقتاً لوجود كتاب متأخر — يرجى مراجعة مسؤول المكتبة لتسوية الغرامة أولاً.
                                </span>
                            </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#E3E9E5]">
                            {isAvailable ? (
                                <button
                                    type="button"
                                    disabled={hasOverdue}
                                    onClick={() => onBorrow(book)}
                                    className="flex-1 min-w-[140px] py-2.5 px-4 rounded-[10px] bg-[#234B4A] hover:bg-[#1B3B3A] disabled:opacity-50 text-white text-sm font-medium flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
                                >
                                    <BookOpen className="w-4 h-4" />
                                    <span>طلب استعارة الكتاب</span>
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    disabled={hasOverdue}
                                    onClick={() => onReserve(book)}
                                    className="flex-1 min-w-[140px] py-2.5 px-4 rounded-[10px] bg-[#234B4A] hover:bg-[#1B3B3A] disabled:opacity-50 text-white text-sm font-medium flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
                                >
                                    <Bookmark className="w-4 h-4" />
                                    <span>حجز في قائمة الانتظار</span>
                                </button>
                            )}

                            {isAvailable && (
                                <button
                                    type="button"
                                    disabled={hasOverdue}
                                    onClick={() => onReserve(book)}
                                    className="py-2.5 px-4 rounded-[10px] border border-[#E3E9E5] bg-white hover:bg-[#F5F7F5] disabled:opacity-50 text-[#263431] text-sm font-medium flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
                                >
                                    <Calendar className="w-4 h-4 text-[#356B64]" />
                                    <span>حجز للاستلام</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
