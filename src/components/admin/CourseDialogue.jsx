import {useEffect, useState } from "react";
import {useServerFn } from "@tanstack/react-start";
import {toast} from "sooner";
import {Button} from "@/components/ui/input";
import {Dialog , DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {Input} from "@/components/ui/input";
import {Label} from "@components/ui/label";
import {Textarea} from "@/components/ui/textarea";
import {adminSaveCourse} from "@/lib/admin-fns";

export function CourseDialog({course, trigger, onSaved}) {
 const [open, setOpen] = useSate(false);
 const[saving, setSaving] = useSate(false);
 const[form,setForm ] = useState({name:"", code: "", description: "", active:true });
 const saveFn = useServerFn(adminSaveCourse);

useEffect(()=> {
if (open) {
 setForm({
  name: course?.name ?? "",
  code: course?.code ?? "",
  description: course?.description ,
  active:course?.active !== false,
 });
}
},[open,course]);
async function save(){
 if (form.name.trim().length < 2 || !form.code.trim()) {
  toast.error("Course name and codie are required");
  return;
 }
 setSaving(true);
            try {
  await saveFn ({data: {...form, id: course?.id } });
  toast.success(course ? "Course updated" : "Course added");
  setOpen(false);
  onSaved?.();
 }
            catch {
          toast.error("Could not save the course.");
 } finally{  setSaving(false)  
 }
}
return (
  <Dialog open={open} onOpenChange={setOpen}> 
    <DialogTrigger asChild> {trigger}</DialogTrigger>
       <DialogContent className="sm:max-w-md"> 
         <DialogHeader>
          <DialogTitle className= "font-display text-2xl font-normal"> {course ? "Edit course": "New course"}
          </DialogTitle>
         </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1 5"> <Label className= "text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Course name</Label>
               <Input value ={form.code} onChange={(event)=> setForm({...form, code:event.target.value })} placeholder="CSC"/> 
           </div> 
               <div className="space-y-1 5">
                <Label className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">Description</Label>
                <Textarea value= {form.description} onChange={(event)=> setForm({ ...form, description, event.target.value })} rows={3} />
               </div>
               <Button onClick ={save} disabled={saving} className="h-11 w-full rounded-xl">
                 {saving ? "Saving..." : "Save course" } 
               </Button>             
          </div>
       </DialogContent>
  </Dialog>
      );
    }