import DeptTree from '@/components/org/DeptTree'
import UserTable from '@/components/org/UserTable'

export default function OrgPage() {
  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-foreground">组织架构</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1"><DeptTree /></div>
        <div className="lg:col-span-2"><UserTable /></div>
      </div>
    </div>
  )
}
