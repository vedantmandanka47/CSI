import {eventBySlug} from '@/lib/public-events';
import Detail from './detail';
export default async function Page({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const event=await eventBySlug(slug);
 return <Detail key={slug} initial={event}/>;
}