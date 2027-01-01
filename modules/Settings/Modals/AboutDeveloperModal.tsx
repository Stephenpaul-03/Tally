import React from "react";
import {View} from "react-native";
import {useTheme} from "react-native-paper";
import {DesignText as Text} from "@/components/DesignText";
import { InformationModal, InformationText, type InformationModalProps } from "./InformationModal";
import { supportLinks } from "../supportLinks";

export function AboutDeveloperModal(props: InformationModalProps) {
  const {colors:c}=useTheme();
  const link = supportLinks.aboutDeveloper;
  return (
    <InformationModal {...props} title="About Developer" link={link} action="View GitHub profile"
      links={[
        { label: "LinkedIn", url: "https://www.linkedin.com/in/stephen-paul-i/", icon: "linkedin" },
        { label: "Email Stephen", url: "mailto:stephenpaul4040@gmail.com", icon: "email-outline" },
      ]}>
      <View style={{flexDirection:"row",alignItems:"center",gap:14}}><View style={{width:48,height:48,borderRadius:24,alignItems:"center",justifyContent:"center",backgroundColor:c.primaryContainer}}><Text style={{color:c.onPrimaryContainer,fontWeight:"800",fontSize:18}}>SP</Text></View><View style={{flex:1,gap:3}}><Text style={{fontSize:19,fontWeight:"800",color:c.onSurface}}>Stephen Paul</Text><Text style={{color:c.onSurfaceVariant}}>Developer</Text></View></View>
      {!link ? <InformationText>A developer page is coming soon.</InformationText> : null}
    </InformationModal>
  );
}
