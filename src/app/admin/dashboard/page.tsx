'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getDashboardStats } from '@/lib/api'
import { 
  Receipt, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  Building2, 
  FileText 
} from 'lucide-react'

interface DashboardStats {
  totalReceipts: number
  pendingReceipts: number
  unmatchedReceipts: number
  approvedReceipts: number
  totalProjects: number
  totalExpenseEntries: number
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await getDashboardStats()
        setStats(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard stats')
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading dashboard...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-red-600">Error: {error}</div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">No data available</div>
      </div>
    )
  }

  const statCards = [
    {
      title: 'Total Receipts',
      value: stats.totalReceipts,
      description: 'All receipts in the system',
      icon: Receipt,
      color: 'text-blue-600',
    },
    {
      title: 'Pending Processing',
      value: stats.pendingReceipts,
      description: 'Receipts awaiting OCR processing',
      icon: Clock,
      color: 'text-yellow-600',
    },
    {
      title: 'Unmatched',
      value: stats.unmatchedReceipts,
      description: 'Receipts needing project assignment',
      icon: AlertTriangle,
      color: 'text-orange-600',
    },
    {
      title: 'Approved',
      value: stats.approvedReceipts,
      description: 'Receipts approved and processed',
      icon: CheckCircle,
      color: 'text-green-600',
    },
    {
      title: 'Active Projects',
      value: stats.totalProjects,
      description: 'Projects available for assignment',
      icon: Building2,
      color: 'text-purple-600',
    },
    {
      title: 'Expense Entries',
      value: stats.totalExpenseEntries,
      description: 'Entries posted to QuickBooks',
      icon: FileText,
      color: 'text-indigo-600',
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">
          Overview of receipt processing and expense management
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {card.title}
              </CardTitle>
              <card.icon className={`h-4 w-4 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <CardDescription className="text-xs text-muted-foreground">
                {card.description}
              </CardDescription>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common tasks and recent activity
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer">
              <h3 className="font-medium">Review Unmatched</h3>
              <p className="text-sm text-gray-600 mt-1">
                {stats.unmatchedReceipts} receipts need attention
              </p>
            </div>
            <div className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer">
              <h3 className="font-medium">Sync Projects</h3>
              <p className="text-sm text-gray-600 mt-1">
                Update project list from Excel
              </p>
            </div>
            <div className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer">
              <h3 className="font-medium">Export Audit Logs</h3>
              <p className="text-sm text-gray-600 mt-1">
                Download activity reports
              </p>
            </div>
            <div className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer">
              <h3 className="font-medium">System Health</h3>
              <p className="text-sm text-gray-600 mt-1">
                Check integrations status
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
