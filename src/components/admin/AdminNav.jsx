import {Link, useRouterState} from "@tanstack/react-router";
import {cn} from "@/lib/utils";

const LINKS = [ 
 {to: "/admin" , label: "Overview", exact: true },
 {to: "/admin/courses" , label: "Courses"},
 {to: "/admin/structure", label: "Structure"},
 {to: "/admin/papers", label: "Papers"},
 {to: "/admin/notes", label: "Notes"},
 {to: "/admin/student" , label: "Students"},
 {to: "/admin/payments" , label: "Payments"},
 {to: "/admin/support" , label: "Support"},
];

export function AdminNav(){
const pathname= useRouterState({select: (state) => state.location.pathname});

return (
 <nav className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 md:mx-0 md:px-0">
{LINKS.map((link) => {
 const active = link.exact ? pathname === link.to :pathname.startsWith(link.to);
 return(
<Link 
key= {link.to}
to={link.to}
className= {cn(
 "shrink-0 rounded-full px-3.5 py-1.5 text-[12px] transition-colors",
 active ? "bg-foreground text-background" : "bg-secondary text-muted-foreground hover:text-foreground",
 )}
 >
 {link.label}
 </Link>
 );
})}
 </nav>
);
}