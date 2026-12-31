import React from "react";
import { DesignText as Text } from "@/components/DesignText";
import { useMotionEnabled } from "@/components/animations/Motion";
import { useAppShell, type ShellTab } from "@/components/AppShellContext";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

export function TabHeaderTitle({tab,title,activeOverride,...props}:Omit<React.ComponentProps<typeof Text>,"children"> & {tab:ShellTab;title:string;activeOverride?:boolean}) {
  const shell=useAppShell();
  const active=activeOverride ?? shell.activeTab===tab;
  const motion=useMotionEnabled();
  const [count,setCount]=React.useState(active?title.length:0);
  React.useEffect(()=>{
    if(!motion){setCount(title.length);return;}
    const target=active?title.length:0;
    const timer=setInterval(()=>setCount(previous=>previous<target?previous+1:previous>target?previous-1:previous),active?28:18);
    const stop=setTimeout(()=>clearInterval(timer),(title.length+2)*28);
    return ()=>{clearInterval(timer);clearTimeout(stop);};
  },[active,motion,title]);
  return <Text {...props} accessibilityLabel={title}>{title.slice(0,count)||" "}</Text>;
}
export function TabHeaderAction({tab,index,count,children,activeOverride}:{tab:ShellTab;index:number;count:number;children:React.ReactNode;activeOverride?:boolean}) {
  const shell=useAppShell();
  const active=activeOverride ?? shell.activeTab===tab,motion=useMotionEnabled();
  const visible=useSharedValue(active?1:0);
  React.useEffect(()=>{
    visible.value=withDelay(motion?(active?count-index-1:index)*45:0,withTiming(active||!motion?1:0,{duration:motion?160:0}));
  },[active,motion,index,count,visible]);
  const style=useAnimatedStyle(()=>({opacity:visible.value,transform:[{translateY:(1-visible.value)*-8}]}));
  return <Animated.View style={[{flexShrink:1},style]}>{children}</Animated.View>;
}
