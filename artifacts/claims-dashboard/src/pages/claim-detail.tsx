import { useState, useEffect } from "react"
import { useRoute } from "wouter"
import { useGetClaim, useProcessClaim, getGetClaimQueryKey } from "@workspace/api-client-react"
import { useQueryClient } from "@tanstack/react-query"
import { motion, AnimatePresence } from "framer-motion"
import { 
  Bot, BrainCircuit, Search, ArrowRightLeft, CheckCircle2, 
  AlertCircle, FileText, User, CreditCard, Building2, Calendar, 
  Stethoscope, FileCode2, Zap, ArrowLeft
} from "lucide-react"
import { Link } from "wouter"
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from "@/components/ui"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import type { AgentStep, PipelineResult } from "@workspace/api-client-react/src/generated/api.schemas"

export default function ClaimDetail() {
  const [, params] = useRoute("/claims/:id")
  const id = Number(params?.id)
  const queryClient = useQueryClient()
  
  const [pipelineResult, setPipelineResult] = useState<PipelineResult | null>(null)
  
  const { data: claim, isLoading: isLoadingClaim } = useGetClaim(id)
  
  const processClaim = useProcessClaim({
    mutation: {
      onSuccess: (data) => {
        setPipelineResult(data)
        queryClient.invalidateQueries({ queryKey: getGetClaimQueryKey(id) })
      }
    }
  })

  // Determine which steps to show (either from live result or we assume none if not run yet during this session)
  // In a fully persistent app, we'd fetch previous AgentRuns from the DB if available, 
  // but based on the provided OpenAPI, we only get them back in the PipelineResult payload on POST.
  
  const handleRunPipeline = () => {
    setPipelineResult(null)
    processClaim.mutate({ id })
  }

  if (isLoadingClaim) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
          <p className="text-muted-foreground animate-pulse">Loading claim details...</p>
        </div>
      </div>
    )
  }

  if (!claim) {
    return (
      <div className="text-center py-20">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Claim Not Found</h2>
        <Link href="/" className="text-primary hover:underline">Return to Dashboard</Link>
      </div>
    )
  }

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'completed': return <Badge variant="success" className="px-3 py-1 text-sm">Completed</Badge>;
      case 'processing': return <Badge variant="warning" className="px-3 py-1 text-sm">Processing</Badge>;
      case 'failed': return <Badge variant="destructive" className="px-3 py-1 text-sm">Failed</Badge>;
      default: return <Badge variant="outline" className="px-3 py-1 text-sm bg-white/5">Pending Action</Badge>;
    }
  }

  const getAgentIcon = (name: string) => {
    if (name.toLowerCase().includes('class')) return <BrainCircuit className="w-5 h-5 text-purple-400" />;
    if (name.toLowerCase().includes('retriev')) return <Search className="w-5 h-5 text-blue-400" />;
    if (name.toLowerCase().includes('recomm')) return <ArrowRightLeft className="w-5 h-5 text-emerald-400" />;
    return <Bot className="w-5 h-5 text-primary" />;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <Link href="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-white transition-colors group">
        <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
        Back to Dashboard
      </Link>

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 bg-card/50 backdrop-blur-md border border-white/5 rounded-2xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[100px] pointer-events-none" />
        
        <div className="space-y-4 relative z-10">
          <div className="flex items-center gap-3">
            {getStatusBadge(claim.status)}
            <span className="text-sm font-mono text-muted-foreground bg-black/30 px-2 py-1 rounded">ID: {claim.id}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-white tracking-tight">
            Claim #{claim.claimNumber}
          </h1>
          <p className="text-lg text-slate-300 max-w-2xl">{claim.denialReason}</p>
        </div>

        <div className="relative z-10 shrink-0">
          <Button 
            size="lg" 
            onClick={handleRunPipeline}
            disabled={processClaim.isPending || claim.status === 'processing'}
            className={cn(
              "w-full md:w-auto text-base",
              claim.status === 'completed' && "bg-secondary text-white hover:bg-secondary/80 border-none shadow-none"
            )}
          >
            {processClaim.isPending ? (
              <>
                <div className="w-5 h-5 mr-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                AI Agents Running...
              </>
            ) : claim.status === 'completed' && !pipelineResult ? (
              <>
                <Zap className="w-5 h-5 mr-2" />
                Re-run AI Pipeline
              </>
            ) : (
              <>
                <Bot className="w-5 h-5 mr-2" />
                Run AI Analysis
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Data */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-white/5">
            <CardHeader className="pb-4">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                Claim Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 mb-1"><User className="w-3 h-3"/> Patient</div>
                  <div className="font-medium text-sm text-white">{claim.patientName}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 mb-1"><Calendar className="w-3 h-3"/> Date</div>
                  <div className="font-medium text-sm text-white">{claim.serviceDate || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 mb-1"><Stethoscope className="w-3 h-3"/> Provider</div>
                  <div className="font-medium text-sm text-white truncate" title={claim.providerName || ''}>{claim.providerName || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 mb-1"><Building2 className="w-3 h-3"/> Insurer</div>
                  <div className="font-medium text-sm text-white">{claim.insurerName || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 mb-1"><FileCode2 className="w-3 h-3"/> Procedure</div>
                  <div className="font-medium text-sm font-mono text-primary">{claim.procedureCode || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 mb-1"><FileCode2 className="w-3 h-3"/> Diagnosis</div>
                  <div className="font-medium text-sm font-mono text-accent">{claim.diagnosisCode || 'N/A'}</div>
                </div>
                <div className="col-span-2 bg-black/20 p-3 rounded-lg border border-white/5 mt-2">
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 mb-1"><CreditCard className="w-3 h-3"/> Amount Billed</div>
                  <div className="text-xl font-bold text-white">${claim.amountBilled?.toFixed(2) || '0.00'}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-white/5">
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Raw Denial Context</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-black/30 p-4 rounded-xl text-xs font-mono leading-relaxed text-slate-300 h-48 overflow-y-auto border border-white/5 custom-scrollbar">
                {claim.rawDenialText}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: AI Pipeline execution */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Agent execution area */}
          <Card className={cn(
            "border-white/5 transition-all duration-500 min-h-[400px] flex flex-col",
            processClaim.isPending ? "border-primary/30 shadow-[0_0_30px_rgba(20,184,166,0.1)]" : ""
          )}>
            <CardHeader className="border-b border-white/5 bg-black/10">
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bot className={cn("w-5 h-5", processClaim.isPending ? "text-primary animate-pulse" : "text-slate-400")} />
                  Autonomous Agent Pipeline
                </div>
                {pipelineResult && (
                  <Badge variant="outline" className="font-mono text-xs">
                    {(pipelineResult.totalDurationMs / 1000).toFixed(2)}s
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex-1 relative bg-gradient-to-b from-transparent to-black/20">
              
              {!processClaim.isPending && !pipelineResult && claim.status !== 'completed' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground p-8 text-center">
                  <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                    <Zap className="w-8 h-8 text-slate-500" />
                  </div>
                  <p className="text-lg font-medium text-white mb-2">Ready to Process</p>
                  <p className="max-w-md">Click the run button above to trigger the multi-agent workflow. The system will classify the denial, retrieve relevant policy snippets, and generate an action plan.</p>
                </div>
              )}

              {processClaim.isPending && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-primary p-8 text-center bg-background/50 backdrop-blur-sm z-10">
                  <div className="relative w-24 h-24 mb-6">
                    <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                    <Bot className="absolute inset-0 m-auto w-8 h-8 text-primary animate-pulse" />
                  </div>
                  <p className="text-xl font-display font-semibold mb-2 animate-pulse">Orchestrating Agents...</p>
                  <p className="text-sm text-slate-400 max-w-sm">
                    Running Classification, Policy Retrieval (RAG), and Action Recommendation...
                  </p>
                </div>
              )}

              {/* Steps visualization */}
              <div className="p-6 space-y-6">
                <AnimatePresence>
                  {pipelineResult?.steps.map((step, idx) => (
                    <motion.div 
                      key={idx}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.3, duration: 0.5, type: "spring" }}
                      className="relative pl-8"
                    >
                      {/* Timeline line */}
                      {idx !== pipelineResult.steps.length - 1 && (
                        <div className="absolute left-[11px] top-8 bottom-[-24px] w-0.5 bg-gradient-to-b from-primary/50 to-transparent" />
                      )}
                      
                      {/* Timeline node */}
                      <div className="absolute left-0 top-1.5 w-6 h-6 rounded-full bg-card border-2 border-primary flex items-center justify-center shadow-[0_0_10px_rgba(20,184,166,0.3)] z-10">
                        <CheckCircle2 className="w-3 h-3 text-primary" />
                      </div>

                      <div className="bg-black/30 border border-white/5 rounded-xl p-5 hover:border-white/10 transition-colors">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            {getAgentIcon(step.agentName)}
                            <h4 className="font-semibold text-white">{step.agentName}</h4>
                          </div>
                          <span className="text-xs font-mono text-muted-foreground">{(step.durationMs / 1000).toFixed(2)}s</span>
                        </div>
                        
                        <div className="space-y-3">
                          {step.reasoning && (
                            <div className="bg-primary/5 border border-primary/10 rounded-lg p-3 text-sm text-slate-300">
                              <span className="text-primary font-semibold text-xs uppercase tracking-wider block mb-1">Reasoning</span>
                              {step.reasoning}
                            </div>
                          )}
                          <div className="text-sm bg-black/40 border border-white/5 rounded-lg p-3 font-mono text-emerald-400/90 whitespace-pre-wrap">
                            {step.output}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

            </CardContent>
          </Card>

          {/* Final Recommendation Highlight */}
          <AnimatePresence>
            {(pipelineResult?.claim.recommendation || claim.recommendation) && !processClaim.isPending && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1, duration: 0.5 }}
              >
                <Card className="bg-gradient-to-br from-primary/20 to-accent/10 border-primary/30 shadow-[0_0_40px_rgba(20,184,166,0.15)]">
                  <CardContent className="p-8">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                        <ArrowRightLeft className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white mb-2">Final Recommended Action</h3>
                        <p className="text-lg text-slate-200 leading-relaxed font-medium">
                          {pipelineResult?.claim.recommendation || claim.recommendation}
                        </p>
                        
                        {/* Relevant Policies Tags if available */}
                        {(pipelineResult?.claim.relevantPolicies || claim.relevantPolicies)?.length ? (
                           <div className="mt-4 flex flex-wrap gap-2">
                             {(pipelineResult?.claim.relevantPolicies || claim.relevantPolicies)?.map((policy, i) => (
                               <Badge key={i} variant="outline" className="bg-black/30 border-primary/20 text-primary-foreground text-xs">
                                 Ref: {policy}
                               </Badge>
                             ))}
                           </div>
                        ) : null}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    </div>
  )
}
