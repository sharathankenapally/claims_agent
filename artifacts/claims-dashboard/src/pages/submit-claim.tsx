import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useLocation } from "wouter"
import { useCreateClaim, getListClaimsQueryKey } from "@workspace/api-client-react"
import { useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Textarea } from "@/components/ui"
import { FileText, Send } from "lucide-react"

// Create a client-side zod schema mirroring CreateClaimBody
const submitSchema = z.object({
  patientName: z.string().min(1, "Patient name is required"),
  claimNumber: z.string().min(1, "Claim number is required"),
  denialReason: z.string().min(1, "Denial reason is required"),
  serviceDate: z.string().optional(),
  procedureCode: z.string().optional(),
  diagnosisCode: z.string().optional(),
  providerName: z.string().optional(),
  insurerName: z.string().optional(),
  amountBilled: z.coerce.number().optional(),
  rawDenialText: z.string().min(10, "Please provide the full denial text"),
})

type SubmitValues = z.infer<typeof submitSchema>

export default function SubmitClaim() {
  const [, setLocation] = useLocation()
  const queryClient = useQueryClient()
  
  const createClaim = useCreateClaim({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getListClaimsQueryKey() })
        setLocation(`/claims/${data.id}`)
      }
    }
  })

  const form = useForm<SubmitValues>({
    resolver: zodResolver(submitSchema),
    defaultValues: {
      patientName: "",
      claimNumber: "",
      denialReason: "",
      serviceDate: "",
      procedureCode: "",
      diagnosisCode: "",
      providerName: "",
      insurerName: "",
      amountBilled: undefined,
      rawDenialText: "",
    }
  })

  const onSubmit = (data: SubmitValues) => {
    createClaim.mutate({ data })
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-display font-bold text-white mb-2 tracking-tight">Submit Denied Claim</h1>
        <p className="text-muted-foreground">Enter the details of a denied claim to run it through the autonomous pipeline.</p>
      </div>

      <Card className="border-white/5">
        <CardHeader className="border-b border-white/5 bg-white/[0.02]">
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            Claim Information
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 md:p-8">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Patient Name *</label>
                <Input {...form.register("patientName")} placeholder="e.g. John Doe" />
                {form.formState.errors.patientName && (
                  <p className="text-xs text-rose-400">{form.formState.errors.patientName.message}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Claim Number *</label>
                <Input {...form.register("claimNumber")} placeholder="e.g. CLM-2024-8921" />
                {form.formState.errors.claimNumber && (
                  <p className="text-xs text-rose-400">{form.formState.errors.claimNumber.message}</p>
                )}
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium text-slate-300">Short Denial Reason *</label>
                <Input {...form.register("denialReason")} placeholder="e.g. Missing prior authorization" />
                {form.formState.errors.denialReason && (
                  <p className="text-xs text-rose-400">{form.formState.errors.denialReason.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Date of Service</label>
                <Input type="date" {...form.register("serviceDate")} className="[&::-webkit-calendar-picker-indicator]:filter-invert" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Amount Billed ($)</label>
                <Input type="number" step="0.01" {...form.register("amountBilled")} placeholder="0.00" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Procedure Code (CPT)</label>
                <Input {...form.register("procedureCode")} placeholder="e.g. 99214" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Diagnosis Code (ICD-10)</label>
                <Input {...form.register("diagnosisCode")} placeholder="e.g. J01.90" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Provider Name</label>
                <Input {...form.register("providerName")} placeholder="e.g. Dr. Smith Clinic" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Insurer Name</label>
                <Input {...form.register("insurerName")} placeholder="e.g. BlueCross" />
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t border-white/5">
              <label className="text-sm font-medium text-slate-300">Raw Denial Text from Insurer (RAG Context) *</label>
              <Textarea 
                {...form.register("rawDenialText")} 
                placeholder="Paste the exact text from the EOB/Denial letter here. The AI will analyze this."
                className="min-h-[200px] font-mono text-sm leading-relaxed"
              />
              {form.formState.errors.rawDenialText && (
                <p className="text-xs text-rose-400">{form.formState.errors.rawDenialText.message}</p>
              )}
            </div>

            <div className="pt-6 flex justify-end">
              <Button type="submit" size="lg" disabled={createClaim.isPending} className="w-full sm:w-auto">
                <Send className="w-4 h-4 mr-2" />
                {createClaim.isPending ? "Creating..." : "Submit Claim for Processing"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
