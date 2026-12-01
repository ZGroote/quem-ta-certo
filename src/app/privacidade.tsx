// Rascunho: revisar com advogado antes de publicar.
import { Body, Heading, Muted, Screen, Title } from "@/components/ui";

export default function Privacidade() {
  return (
    <Screen>
      <Title>Política de privacidade</Title>
      <Muted>Atualizado em 1º de dezembro de 2026</Muted>
      <Body>
        Esta política explica como a DRTechnology trata dados pessoais no Quem Tá Certo?, conforme a Lei Geral de
        Proteção de Dados (LGPD).
      </Body>
      <Heading>Dados tratados</Heading>
      <Body>
        Tratamos os nomes e as versões que você digita nos casos. Quem abre um caso precisa de conta, então tratamos
        também o e-mail e os dados necessários para manter a conta (quem só responde a um convite não precisa de conta).
        Podemos tratar seus votos e denúncias para operar o Tribunal do Povo e moderar o serviço.
      </Body>
      <Body>
        Para ajudar a limitar abusos, geramos e guardamos um código embaralhado derivado do endereço IP. O endereço IP
        em si não é guardado.
      </Body>
      <Heading>Como usamos os dados</Heading>
      <Body>
        Usamos esses dados para gerar o julgamento, exibir o resultado, manter seu histórico e sua conta, contabilizar
        votos, analisar denúncias, moderar conteúdo e proteger o serviço contra abusos.
      </Body>
      <Heading>Compartilhamento e fornecedores</Heading>
      <Body>
        Enviamos o conteúdo necessário à Anthropic para gerar o julgamento com inteligência artificial e usamos a
        Supabase para hospedar dados e autenticação. Esses fornecedores tratam dados para prestar seus serviços. A
        DRTechnology não vende seus dados pessoais.
      </Body>
      <Heading>Casos públicos</Heading>
      <Body>
        Um caso só é publicado no Tribunal do Povo com autorização dos dois lados. A publicação pode exibir os nomes e
        as versões do caso aos visitantes do Tribunal. Você pode retirar a autorização e pedir que o caso deixe de ser
        público pelos controles disponíveis no app.
      </Body>
      <Heading>Retenção</Heading>
      <Body>
        Guardamos dados pelo tempo necessário para oferecer o serviço, cumprir obrigações legais, resolver disputas e
        prevenir abusos. O histórico salvo no aparelho permanece no dispositivo até ser removido pelo usuário ou pelo
        sistema. Cópias técnicas de segurança podem levar algum tempo para expirar.
      </Body>
      <Heading>Seus direitos</Heading>
      <Body>
        Você pode solicitar confirmação e acesso aos dados, correção de informações incompletas ou desatualizadas e
        exclusão de dados pessoais, observadas as hipóteses legais de retenção. No Perfil, a opção “Excluir minha conta”
        apaga a conta, os votos e os casos abertos associados, conforme indicado no app.
      </Body>
      <Heading>Contato do encarregado</Heading>
      <Body>
        Para exercer seus direitos ou tirar dúvidas sobre privacidade, fale com o encarregado de dados:
        contato@drtechnology.com.br (endereço de contato placeholder).
      </Body>
    </Screen>
  );
}
