"use client"

import { version } from "../package.json"
import { useLang } from "@/lib/psystat/i18n"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

export function FormsReleaseNotes() {
  const { t } = useLang()
  return (
    <div className="mt-8 border-t pt-4 text-center text-xs text-muted-foreground">
      <Dialog>
        <DialogTrigger className="min-h-10 rounded-lg px-3 hover:text-foreground hover:underline">
          CM Forms · v{version} · {t("Yeniliklər", "What's new")}
        </DialogTrigger>
        <DialogContent className="workspace-more-sheet max-h-[80dvh] overflow-y-auto text-left">
          <DialogTitle>{t("CM Forms · Yeniliklər", "CM Forms · What's new")}</DialogTitle>
          <div className="grid gap-4 text-sm leading-6">
            <section>
              <strong>v{version} · 26.12.2026</strong>
              <p className="mt-1">{t("Sorğu cavablarının göndərilməsi və saxlanması daha təhlükəsiz oldu. Formanın doldurulması zamanı yoxlamalar və mobil istifadə təkmilləşdirildi.", "Survey answer submission and storage became more secure. Validation and mobile form usability were improved.")}</p>
            </section>
            <section className="border-t pt-3">
              <strong>v5.0.0-beta.2 · 22.12.2026</strong>
              <p className="mt-1">{t("Cavabları göndərməzdən əvvəl yoxlama addımı və daha aydın sorğu naviqasiyası əlavə edildi.", "A review step before submitting answers and clearer survey navigation were added.")}</p>
            </section>
            <section className="border-t pt-3">
              <strong>v5.0.0-beta.1 · 21.12.2026</strong>
              <p className="mt-1">{t("CM Forms şəxsi kabinet və təyin olunmuş sorğularla əlaqələndirildi. Pasiyentlərə göndərilən sorğular və ev tapşırıqları üçün vahid keçid yaradıldı.", "CM Forms was connected to the patient cabinet and assigned surveys, creating a unified place for patient questionnaires and homework.")}</p>
            </section>
          </div>
        </DialogContent>
      </Dialog>
      <span className="ml-2">© CM Forms</span>
    </div>
  )
}
