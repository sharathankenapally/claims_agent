import { useListClaims, useLoadSampleClaims, getListClaimsQueryKey } from "@workspace/api-client-react"
import { useQueryClient } from "@tanstack/react-query"
import { Link } from "wouter"
import { motion } from "framer-motion"
import { FileText, CheckCircle2, Clock, XCircle, ArrowRight, Activity, Database } from "lucide-react"
import { format } from "date-fns"
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from "@/components/ui"

export default function Dashboard() {
  const queryClient = useQueryClient()
  const { data: claims = [], isLoading } = useListClaims()
  
  const loadSamples = useLoadSampleClaims({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListClaimsQueryKey() })
      }
    }
  })

  // Calculate stats
  const stats = {
    total: claims.length,
    pending: claims.filter(c => c.status === "pending").length,
    processing: claims.filter(c => c.status === "processing").length,
    completed: claims.filter(c => c.status === "completed").length,
    failed: claims.filter(c => c.status === "failed").length,
  }

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'completed': return <Badge variant="success">Completed</Badge>;
      case 'processing': return <Badge variant="warning">Processing</Badge>;
      case 'failed': return <Badge variant="destructive">Failed</Badge>;
      default: return <Badge variant="outline" className="text-slate-300">Pending</Badge>;
    }
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-white mb-2 tracking-tight">Claims Overview</h1>
          <p className="text-muted-foreground">Monitor and process denied healthcare claims autonomously.</p>
        </div>
        <Button 
          onClick={() => loadSamples.mutate()} 
          disabled={loadSamples.isPending}
          variant="outline"
          className="group"
        >
          <Database className="w-4 h-4 mr-2 text-primary group-hover:rotate-12 transition-transform" />
          {loadSamples.isPending ? "Loading..." : "Load Sample Data"}
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { title: "Total Claims", value: stats.total, icon: FileText, color: "text-blue-400", bg: "bg-blue-500/10" },
          { title: "Pending Review", value: stats.pending, icon: Clock, color: "text-amber-400", bg: "bg-amber-500/10" },
          { title: "Successfully Processed", value: stats.completed, icon: CheckCircle2, color: "text-emerald-400", bg: "bg-emerald-500/10" },
          { title: "Failed / Needs Manual", value: stats.failed, icon: XCircle, color: "text-rose-400", bg: "bg-rose-500/10" },
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1, duration: 0.5, ease: "easeOut" }}
          >
            <Card className="hover:border-white/10 transition-colors group">
              <CardContent className="p-6 flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                  <p className="text-3xl font-display font-bold text-white group-hover:scale-105 transition-transform origin-left">{stat.value}</p>
                </div>
                <div className={`w-12 h-12 rounded-2xl ${stat.bg} flex items-center justify-center`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Claims Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.5 }}
      >
        <Card className="overflow-hidden border-white/5">
          <CardHeader className="border-b border-white/5 bg-white/[0.02]">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Recent Denied Claims
            </CardTitle>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-black/20 text-muted-foreground font-medium border-b border-white/5">
                <tr>
                  <th className="px-6 py-4 rounded-tl-lg">Patient & Claim #</th>
                  <th className="px-6 py-4">Denial Reason</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Date Added</th>
                  <th className="px-6 py-4 text-right rounded-tr-lg">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <div className="w-8 h-8 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                        Loading claims...
                      </div>
                    </td>
                  </tr>
                ) : claims.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
                      <p>No claims found in the system.</p>
                      <p className="text-xs mt-1">Click 'Load Sample Data' to populate test claims.</p>
                    </td>
                  </tr>
                ) : (
                  claims.map((claim) => (
                    <tr key={claim.id} className="hover:bg-white/[0.02] transition-colors group">
                      <td className="px-6 py-4">
                        <div className="font-medium text-white mb-1">{claim.patientName}</div>
                        <div className="text-xs text-muted-foreground font-mono bg-black/20 inline-block px-2 py-0.5 rounded">
                          #{claim.claimNumber}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="max-w-[300px] truncate text-slate-300" title={claim.denialReason}>
                          {claim.denialReason}
                        </div>
                        {claim.denialType && (
                          <div className="text-xs text-primary mt-1">Class: {claim.denialType}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(claim.status)}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground whitespace-nowrap">
                        {format(new Date(claim.createdAt), "MMM d, yyyy")}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link 
                          href={`/claims/${claim.id}`}
                          className="inline-flex items-center justify-center h-8 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-white transition-colors border border-white/5 group-hover:border-white/10 text-xs font-medium"
                        >
                          View Details
                          <ArrowRight className="w-3 h-3 ml-1.5 opacity-50 group-hover:translate-x-1 group-hover:opacity-100 transition-all" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </motion.div>
    </div>
  )
}
