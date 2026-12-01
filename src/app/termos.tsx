// Rascunho: revisar com advogado antes de publicar.
import { Body, Heading, Muted, Screen, Title } from "@/components/ui";

export default function Termos() {
  return (
    <Screen>
      <Title>Termos de uso</Title>
      <Muted>Atualizado em 1º de dezembro de 2026</Muted>
      <Body>
        Ao usar o Quem Tá Certo?, serviço da DRTechnology, você concorda com estes termos. Se não concordar, não use o
        serviço.
      </Body>
      <Heading>O que é o serviço</Heading>
      <Body>
        O app cria julgamentos fictícios a partir das versões enviadas e pode usar inteligência artificial para analisar
        o caso. É só entretenimento: o resultado não é aconselhamento jurídico ou psicológico, nem substitui a avaliação
        de profissionais.
      </Body>
      <Heading>Quem pode usar</Heading>
      <Body>
        Você precisa ter pelo menos 13 anos para usar o serviço. Se for menor de idade, use com autorização e
        acompanhamento de seu responsável legal.
      </Body>
      <Heading>O que você envia</Heading>
      <Body>
        Você é responsável pelo conteúdo que escreve e declara ter autorização para citar outras pessoas. Não envie
        conteúdo ofensivo, discurso de ódio, assédio, dados pessoais de terceiros ou spam. Evite incluir informações
        sensíveis suas ou de outras pessoas.
      </Body>
      <Heading>Tribunal do Povo</Heading>
      <Body>
        Um caso só aparece no Tribunal do Povo quando os dois lados autorizam a publicação. Casos públicos podem receber
        votos e reações. A DRTechnology pode moderar, ocultar ou remover conteúdo que viole estes termos ou a lei.
      </Body>
      <Heading>Denúncias e medidas</Heading>
      <Body>
        Você pode denunciar conteúdo pelo app. Denúncias são analisadas e podem resultar na remoção do conteúdo ou no
        bloqueio da conta responsável, conforme a gravidade e reincidência.
      </Body>
      <Heading>Uso e disponibilidade</Heading>
      <Body>
        Podemos aplicar limites de uso para manter o serviço seguro e disponível. O serviço e seus recursos podem mudar,
        ser suspensos ou encerrados. Sempre que possível, informaremos mudanças relevantes.
      </Body>
      <Heading>Lei aplicável</Heading>
      <Body>
        Estes termos seguem as leis da República Federativa do Brasil. Fica eleito o foro do domicílio do consumidor,
        conforme a legislação aplicável.
      </Body>
      <Heading>Contato</Heading>
      <Body>Dúvidas sobre estes termos: contato@drtechnology.com.br (endereço de contato placeholder).</Body>
    </Screen>
  );
}
