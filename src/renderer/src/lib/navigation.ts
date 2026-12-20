import {
  AlertCircle,
  BarChart3,
  Building,
  Building2,
  Calendar,
  CheckSquare,
  FileText,
  Files,
  FolderOpen,
  Home,
  Layers,
  Lock,
  Send,
  Share2,
  Users,
  type LucideIcon
} from 'lucide-react'

export type NavigationItem = {
  label: string
  path: string
  icon: LucideIcon
}

export type NavigationGroup = {
  label: string
  icon?: LucideIcon
  items: readonly NavigationItem[]
}

export const navigationGroups: readonly NavigationGroup[] = [
  {
    label: 'Điều hướng',
    items: [{ label: 'Trang chủ', path: '/', icon: Home }]
  },
  {
    label: 'Văn bản',
    icon: FolderOpen,
    items: [
      { label: 'Lịch', path: '/schedules', icon: Calendar },
      { label: 'Văn bản đến', path: '/incoming-documents', icon: FileText },
      { label: 'Văn bản đi', path: '/outgoing-documents', icon: Send },
      { label: 'Thống kê', path: '/statistics', icon: BarChart3 }
    ]
  },
  {
    label: 'Thêm',
    icon: Layers,
    items: [
      { label: 'Đơn vị / phòng ban', path: '/departments', icon: Building2 },
      { label: 'Người xử lý / người ký', path: '/people', icon: Users },
      { label: 'Cơ quan gửi / nhận', path: '/partners', icon: Building },
      { label: 'Yêu cầu xử lý', path: '/requirements', icon: CheckSquare },
      { label: 'Độ mật', path: '/confidentiality-levels', icon: Lock },
      { label: 'Loại tài liệu', path: '/document-types', icon: Files },
      { label: 'Mức độ khẩn', path: '/urgency-levels', icon: AlertCircle },
      { label: 'Hình thức gửi', path: '/delivery-methods', icon: Share2 }
    ]
  }
]
