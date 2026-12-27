// 매물 등록 양식에서 고를 수 있는 차종. 검색용 목록(catalog)에 없는 단종·신차도 담는다.
// 클라이언트·서버 공용 (비밀값 없음).
import { MAKES, baseName, type BodyType } from "../catalog";
import { MODEL_KO } from "./fields";

export interface StockModel {
  /** 손님에게 보이는 영어 이름 */
  name: string;
  ko: string;
  body: BodyType;
}

const list = (body: BodyType, names: string): StockModel[] =>
  names.split(",").map((pair) => {
    const [name, ko] = pair.trim().split("=");
    return { name, ko: ko ?? name, body };
  });

const EXTRA: Record<string, StockModel[]> = {
  hyundai: [
    ...list("sedan", "Accent=엑센트,Verna=베르나,Aslan=아슬란,Genesis=제네시스 (2008~2016),Equus=에쿠스,Ioniq=아이오닉,Ioniq 6=아이오닉 6"),
    ...list("hatchback", "i30,i40,Click=클릭"),
    ...list("coupe", "Veloster=벨로스터,Genesis Coupe=제네시스 쿠페,Tuscani=투스카니"),
    ...list("suv", "Venue=베뉴,Casper=캐스퍼,Nexo=넥쏘,Maxcruz=맥스크루즈,Veracruz=베라크루즈,Ioniq 9=아이오닉 9"),
    ...list("truck", "Mighty=마이티"),
    ...list("van", "County=카운티,Solati=쏠라티"),
  ],
  kia: [
    ...list("hatchback", "Ray=레이"),
    ...list("sedan", "Pride=프라이드,Forte=포르테,Cerato=쎄라토,Lotze=로체,K7,K9,Stinger=스팅어"),
    ...list("suv", "Seltos=셀토스,Niro=니로,EV3,EV5,EV9,Stonic=스토닉,Soul=쏘울,Mohave=모하비"),
    ...list("van", "Carens=카렌스,PV5"),
    ...list("truck", "Tasman=타스만"),
  ],
  genesis: [...list("sedan", "G90,EQ900"), ...list("suv", "GV60")],
  kgm: [
    ...list("suv", "Korando=코란도,Actyon=액티언,Kyron=카이런"),
    ...list("truck", "Musso=무쏘,Korando Sports=코란도 스포츠,Actyon Sports=액티언 스포츠"),
    ...list("van", "Korando Turismo=코란도 투리스모,Rodius=로디우스"),
    ...list("sedan", "Chairman=체어맨"),
  ],
  chevrolet: [
    ...list("sedan", "Malibu=말리부,Cruze=크루즈,Aveo=아베오,Lacetti=라세티,Impala=임팔라,Alpheon=알페온,Tosca=토스카"),
    ...list("hatchback", "Matiz=마티즈,Bolt EV=볼트 EV"),
    ...list("suv", "Orlando=올란도,Captiva=캡티바,Winstorm=윈스톰,Equinox=이쿼녹스,Traverse=트래버스,Tahoe=타호"),
    ...list("van", "Damas=다마스"),
    ...list("truck", "Labo=라보,Colorado=콜로라도"),
  ],
  "renault-korea": [
    ...list("sedan", "SM3,SM5,SM7"),
    ...list("suv", "XM3,QM3,QM5,Grand Koleos=그랑 콜레오스"),
    ...list("hatchback", "Twizy=트위지"),
    ...list("van", "Master=마스터"),
  ],
  bmw: [
    ...list("hatchback", "1 Series=1시리즈"),
    ...list("coupe", "2 Series=2시리즈,4 Series=4시리즈,8 Series=8시리즈,Z4"),
    ...list("sedan", "6 Series=6시리즈,7 Series=7시리즈,i4,i5,i7"),
    ...list("suv", "X1,X2,X3,X4,X6,X7,iX,iX3"),
  ],
  "mercedes-benz": [
    ...list("hatchback", "A-Class=A클래스,B-Class=B클래스"),
    ...list("sedan", "S-Class=S클래스,CLA-Class=CLA,CLS-Class=CLS,EQE,EQS"),
    ...list("coupe", "SL-Class=SL,AMG GT"),
    ...list("suv", "GLA-Class=GLA,GLB-Class=GLB,GLK-Class=GLK,GLE-Class=GLE,GLS-Class=GLS,G-Class=G클래스,EQA,EQB"),
  ],
  audi: [...list("sedan", "A3,A7,A8,e-tron GT"), ...list("coupe", "A5,TT"), ...list("suv", "Q2,Q3,Q5,Q7,Q8,Q4 e-tron,e-tron")],
  volkswagen: [
    ...list("sedan", "Jetta=제타,Passat=파사트,CC,Arteon=아테온"),
    ...list("hatchback", "Polo=폴로"),
    ...list("coupe", "Beetle=비틀,Scirocco=시로코"),
    ...list("suv", "Touareg=투아렉,Atlas=아틀라스,ID.4"),
  ],
};

/** 제조사 이름(영어)으로 고를 수 있는 모델 목록. 목록에 없는 제조사면 빈 배열. */
export function stockModels(makeName: string): StockModel[] {
  const make = MAKES.find((m) => baseName(m.name) === makeName);
  if (!make) return [];
  return [...make.models.map((m) => ({ name: baseName(m.name), ko: MODEL_KO[m.slug] ?? m.name, body: m.body })), ...(EXTRA[make.slug] ?? [])];
}
