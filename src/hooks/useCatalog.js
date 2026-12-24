import {useQuery} from "@tanstack/react-query";
import{base44} from "@/api/base44Client";

const rows = (result) => (Array.isArray(result) ? result : (result?.item ?? []));
//The course catalogue is readable by any signed-in student (writes stay admin-only),
//so it loads straight from the database and is cached for the sesion.
export function useCatalog() {
return useQuery ({
queryKEY:["catalog"],
staleTime: 60_000,
queryFn: async () => {

 const [courses,years,semesters, units] = await Promise.all([
  base44.entities.Course.list({sort:"name", limit:100}),
  base44.entities.AcademicYear.list({sort:"position", limit:200}),
  base44.entities.Semester.list({sort:"position",limit: 200}),
  base44.entities.Unitlist({sort:"code",limit:500}),
 ]);
 return{
  courses:rows(courses),
  years:rows(years),
  semester:rows(semester),
  units:rows(units),
 };
},
});
}