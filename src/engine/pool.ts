import type { Champion, Role } from './types'

export const roles: Role[] = ['TOP','JGL','MID','ADC','SUP']
export const axes = ['Engage','Frontline','Burst','Scaling','Range','Peel']
export const keyOf = (name:string) => name.toLowerCase().replace(/[^a-z0-9]/g,'')
/** Subjective coaching priors, 1-9 per axis. No patch statistics. */
const groups: Record<Role,string> = {
 TOP: `Aatrox 665634
Ambessa 766633
Camille 857743
Fiora 446832
Gnar 876668
Gwen 457843
Jax 767844
K'Sante 795538
Kennen 847762 MID
Malphite 995538
Ornn 994779
Renekton 776434
Rumble 656672 MID
Shen 685449
Sion 894638
Jayce 326693 MID
Gragas 877678 JGL MID
Poppy 785539 JGL SUP
Yone 757843 MID
Zac 985648 JGL
Irelia 657642 MID
Urgot 565655
Kayle 223994
Cho'Gath 687668
Darius 475622
Garen 476622
Illaoi 376633
Kled 876435
Mordekaiser 576745
Nasus 374845
Olaf 575522 JGL
Quinn 537552
Riven 667633
Sett 775545
Singed 675643
Teemo 225773
Tryndamere 455832
Vladimir 456832 MID
Volibear 775533 JGL
Warwick 676535 JGL
Yorick 364753
Gangplank 336993
Dr. Mundo 395732`,
 JGL: `Vi 966634
Xin Zhao 765445
Sejuani 994648
Jarvan IV 976545
Lee Sin 767447
Wukong 876634 TOP
Viego 656832
Nocturne 956432
Kindred 325987
Maokai 984679 SUP
Nidalee 327493
Elise 638464
Lillia 756874
Skarner 994537
Trundle 574546 TOP
Ivern 434689
Rek'Sai 867434
Pantheon 757435 TOP MID SUP
Sylas 767743 MID
Taliyah 526788 MID
Karthus 316993
Rell 994638 SUP
Shyvana 555763
Amumu 895658
Bel'Veth 555842
Briar 766532
Diana 757733 MID
Ekko 647743 MID
Evelynn 539642
Fiddlesticks 838774
Graves 345753
Hecarim 875633
Kayn 657743
Kha'Zix 538632
Master Yi 335922
Naafiri 647642 MID
Nunu & Willump 874546
Rammus 894537
Rengar 748632 TOP
Shaco 527544
Udyr 684533`,
 MID: `Ahri 737675
Akali 649722 TOP
Annie 838666
Azir 545999
Aurora 647772 TOP
Cassiopeia 335878
Corki 326893 ADC
Galio 985669
Hwei 426898
LeBlanc 729552
Lissandra 866658
Neeko 837667 SUP
Orianna 536889
Ryze 545756 TOP
Syndra 429786
Twisted Fate 736565
Viktor 426898
Yasuo 656737 TOP
Zoe 438693
Veigar 436898
Tristana 536877 ADC
Aurelion Sol 425998
Mel 327884
Vex 838766
Lux 438796 SUP
Akshan 337652
Anivia 335889
Brand 326873 SUP
Fizz 639632
Heimerdinger 235878 TOP SUP
Kassadin 537932
Katarina 538832
Malzahar 536778
Qiyana 748633
Talon 638532 JGL
Xerath 428994 SUP
Zed 639632
Swain 575767 SUP ADC`,
 ADC: `Aphelios 325992
Ashe 835788
Caitlyn 326893
Draven 336552
Ezreal 325893
Jhin 536785
Jinx 225993
Kai'Sa 536952
Kalista 635456
Lucian 436552
Miss Fortune 335882
Samira 656832
Senna 424998 SUP
Sivir 335884
Smolder 225992
Varus 637885
Vayne 335956 TOP
Xayah 335878
Zeri 335983
Kog'Maw 224992
Ziggs 326996 MID
Yunara 335973
Twitch 435992
Nilah 655746`,
 SUP: `Alistar 994449
Bard 735688
Blitzcrank 865556
Braum 574579
Janna 324799
Karma 435678 MID
Leona 994436
Lulu 324789
Milio 224799
Nami 635788
Nautilus 994547
Pyke 848442
Rakan 974679
Renata Glasc 635789
Soraka 224788
Tahm Kench 584549 TOP
Thresh 875589
Yuumi 214788
Zilean 424899 MID
Seraphine 535899 ADC MID
Taric 584599
Sona 324898
Morgana 535799
Zyra 535787
Vel'Koz 437895 MID`
}
const physical=new Set('aatrox ambessa camille fiora gnar jax ksante renekton jayce poppy yone irelia urgot darius garen illaoi kled nasus olaf quinn riven sett tryndamere yorick gangplank vi xinzhao jarvaniv leesin wukong viego nocturne kindred trundle reksai pantheon belveth briar graves hecarim khazix masteryi naafiri rengar shaco corki yasuo tristana akshan qiyana talon zed pyke'.split(' '))
const hybrid=new Set('kaisa varus kogmaw smolder ezreal zeri udyr volibear warwick sion shen malphite drmundo skarner shyvana nunuandwillump tahmkench'.split(' '))
const split=new Set('fiora camille jax yorick tryndamere trundle yone gwen twistedfate nasus shen irelia'.split(' '))
function damage(id:string,role:Role):Champion['damage']{
 if(hybrid.has(id))return 'Mixed'
 if(physical.has(id)||role==='ADC'&&id!=='ziggs')return 'AD'
 return 'AP'
}
export const champions: Champion[] = roles.flatMap(role=>groups[role].split('\n').map(line=>{
 const [,name,s,extra] = line.match(/^(.+) (\d{6})(.*)$/)!
 const stats = [...s].map(v=>Number(v)*10)
 const id=keyOf(name); return {id,name,damage:damage(id,role),roles:[role,...extra.trim().split(' ').filter(Boolean) as Role[]],stats,
 tags:[...axes.filter((_,i)=>stats[i]>=70),...(split.has(id)?['Split push']:[]),...(stats[3]<=50?['Early']:stats[3]>=80?['Late']:[])]}
}))
export const pool = new Map(champions.map(c=>[c.id,c]))



