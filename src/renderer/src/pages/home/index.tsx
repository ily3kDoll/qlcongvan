import { ArrowRight, BarChart3, FileText, Inbox, Send } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

const quickLinks = [
  {
    title: 'Văn bản đến',
    description: 'Theo dõi, phân loại và xử lý văn bản mới tiếp nhận.',
    path: '/incoming-documents',
    icon: Inbox
  },
  {
    title: 'Văn bản đi',
    description: 'Soạn thảo và quản lý các văn bản đã phát hành.',
    path: '/outgoing-documents',
    icon: Send
  },
  {
    title: 'Thống kê & Biểu đồ',
    description: 'Theo dõi xu hướng, tiến độ xử lý và phân bổ văn bản theo đơn vị, loại văn bản.',
    path: '/statistics',
    icon: BarChart3
  }
]

export function Home(): React.JSX.Element {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-8">
      <section aria-labelledby="home-title" className="space-y-2">
        <p className="text-sm font-medium text-primary">Quản lý công văn</p>
        <h1 id="home-title" className="text-3xl font-semibold tracking-tight text-balance">
          Xin chào, chúc bạn một ngày làm việc hiệu quả
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Truy cập nhanh các nghiệp vụ thường dùng và quản lý dữ liệu tập trung từ một nơi.
        </p>
      </section>

      <section aria-labelledby="quick-actions-title" className="space-y-4">
        <div>
          <h2 id="quick-actions-title" className="text-lg font-semibold">
            Truy cập nhanh
          </h2>
          <p className="text-sm text-muted-foreground">Chọn một nghiệp vụ để bắt đầu.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {quickLinks.map((item): React.JSX.Element => {
            const Icon = item.icon
            return (
              <article
                key={item.path}
                className="group rounded-xl border bg-card p-5 shadow-sm transition-colors hover:border-primary/40 hover:bg-accent/40"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
                    <Icon aria-hidden="true" className="size-5" />
                  </div>
                  <Button asChild variant="ghost" size="icon" aria-label={`Mở ${item.title}`}>
                    <Link to={item.path}>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
                <h3 className="mt-5 text-base font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.description}</p>
              </article>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="overview-title" className="rounded-xl border bg-muted/30 p-5">
        <div className="flex items-start gap-3">
          <FileText aria-hidden="true" className="mt-0.5 size-5 text-primary" />
          <div>
            <h2 id="overview-title" className="font-semibold">
              Tổng quan hệ thống
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              Dùng thanh tìm kiếm ở đầu trang hoặc menu bên trái để truy cập các danh mục cấu hình.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
