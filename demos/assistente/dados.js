/* Base de conhecimento da demonstração. Tudo aqui é inventado: evento, marca,
   salas, horários e nomes. Cada documento é dividido em páginas, cada página em
   blocos e cada bloco em frases. A busca e as citações trabalham por frase. */
(function (root) {
  'use strict';

  var BASE = {
    evento: 'Congresso Vértice de Cardiologia 2027',
    documentos: [
      {
        id: 'programacao',
        titulo: 'Programação científica',
        resumo: 'Sessões, salas e horários dos 3 dias',
        paginas: [
          {
            titulo: 'Visão geral',
            blocos: [
              { t: 'O evento', f: [
                'O Congresso Vértice de Cardiologia 2027 acontece de 14 a 16 de outubro de 2027, no Centro de Convenções Horizonte.',
                'O dia 1 é quinta-feira, 14 de outubro, o dia 2 é sexta-feira, 15 de outubro, e o dia 3 é sábado, 16 de outubro.',
                'As sessões científicas começam às 9h00 nos três dias.',
                'Nos dias 1 e 2 a programação científica termina às 18h00, e no dia 3 termina às 13h00, depois da sessão de encerramento.'
              ] },
              { t: 'Salas', f: [
                'O Auditório Atlas fica no piso térreo e recebe as conferências e as mesas-redondas principais.',
                'A Sala Boreal e a Sala Cobalto ficam no piso 1 e recebem as sessões temáticas.',
                'A Sala Delta fica no piso 1 e recebe as oficinas práticas, com 40 vagas por turma.',
                'A área de pôsteres fica dentro do Pavilhão de Exposições, perto da praça de alimentação.',
                'Mudanças de sala ou de horário são avisadas nos painéis do Foyer e no balcão de informações.'
              ] }
            ]
          },
          {
            titulo: 'Dia 1: quinta-feira, 14 de outubro',
            blocos: [
              { lista: true, f: [
                'No dia 1, das 9h00 às 10h00, o Auditório Atlas recebe a cerimônia de abertura e a conferência "Prevenção cardiovascular na próxima década", com a Dra. Helena Exemplo.',
                'No dia 1, das 10h30 às 12h30, o Auditório Atlas recebe a mesa-redonda "Hipertensão de difícil controle", coordenada pelo Dr. Caio Modelo.',
                'No dia 1, das 10h30 às 12h30, a Sala Boreal recebe a sessão "Insuficiência cardíaca no consultório", com a Dra. Rita Amostra.',
                'No dia 1, das 10h30 às 12h30, a Sala Cobalto recebe a sessão "Arritmias: casos comentados", com o Dr. Bruno Fictício.',
                'No dia 1, das 12h45 às 13h45, o Auditório Atlas recebe o simpósio satélite da Lumivia, "Novos caminhos no controle do colesterol", com a Dra. Lia Genérica.',
                'No dia 1, das 14h00 às 15h30, o Auditório Atlas recebe a sessão "Imagem cardíaca: quando pedir cada exame", com o Dr. Davi Teste.',
                'No dia 1, das 14h00 às 15h30, a Sala Boreal recebe a sessão "Cardiologia do esporte", com a Dra. Nina Modelo.',
                'No dia 1, das 14h00 às 17h00, a Sala Delta recebe a oficina prática de ecocardiografia, turma A.',
                'No dia 1, das 16h00 às 18h00, o Auditório Atlas recebe a mesa-redonda "Doença coronária crônica", coordenada pela Dra. Rita Amostra.',
                'No dia 1, das 18h30 às 20h00, o Pavilhão de Exposições recebe o coquetel de abertura, para todos os participantes com crachá.'
              ] }
            ]
          },
          {
            titulo: 'Dia 2: sexta-feira, 15 de outubro',
            blocos: [
              { lista: true, f: [
                'No dia 2, das 9h00 às 10h00, o Auditório Atlas recebe a conferência "Coração e diabetes: cuidado integrado", com o Dr. Caio Modelo.',
                'No dia 2, das 10h30 às 12h30, o Auditório Atlas recebe a mesa-redonda "Valvopatias: do diagnóstico ao tratamento", coordenada pela Dra. Helena Exemplo.',
                'No dia 2, das 10h30 às 12h30, a Sala Boreal recebe a sessão "Cardiologia da mulher", com a Dra. Nina Modelo.',
                'No dia 2, das 10h30 às 12h30, a Sala Cobalto recebe a sessão "Reabilitação cardíaca na prática", com o Dr. Davi Teste.',
                'No dia 2, das 13h00 às 14h00, os autores ficam ao lado dos seus pôsteres, na área de pôsteres, para conversar com os visitantes.',
                'No dia 2, das 14h00 às 15h30, o Auditório Atlas recebe a sessão "Emergências cardiológicas: casos comentados", com o Dr. Bruno Fictício.',
                'No dia 2, das 14h00 às 15h30, a Sala Cobalto recebe a sessão "Cardiopatias congênitas no adulto", com a Dra. Lia Genérica.',
                'No dia 2, das 14h00 às 17h00, a Sala Delta recebe a oficina prática de eletrocardiograma, turma A.',
                'No dia 2, das 16h00 às 18h00, o Auditório Atlas recebe a mesa-redonda "Metas de pressão e de colesterol", coordenada pelo Dr. Davi Teste.'
              ] }
            ]
          },
          {
            titulo: 'Dia 3: sábado, 16 de outubro',
            blocos: [
              { lista: true, f: [
                'No dia 3, das 9h00 às 10h00, o Auditório Atlas recebe a conferência "O futuro do cuidado cardiovascular", com a Dra. Rita Amostra.',
                'No dia 3, das 9h00 às 12h00, a Sala Delta recebe a oficina prática de ecocardiografia, turma B.',
                'No dia 3, das 10h30 às 12h00, o Auditório Atlas recebe a sessão "Melhores trabalhos do congresso", com a entrega do prêmio de melhor pôster.',
                'No dia 3, das 10h30 às 12h00, a Sala Boreal recebe a sessão "Cardio-oncologia", com o Dr. Caio Modelo.',
                'No dia 3, das 12h00 às 13h00, o Auditório Atlas recebe a sessão de encerramento, com a Dra. Helena Exemplo.',
                'No dia 3 não há simpósio satélite nem sessões à tarde.'
              ] }
            ]
          },
          {
            titulo: 'Oficinas, pôsteres e simpósio satélite',
            blocos: [
              { t: 'Oficinas práticas', f: [
                'As oficinas práticas da Sala Delta têm 40 vagas por turma e exigem reserva de vaga no balcão de informações, no Foyer.',
                'A reserva de vaga nas oficinas abre às 8h00 do dia da oficina e segue a ordem de chegada.'
              ] },
              { t: 'Pôsteres', f: [
                'Os pôsteres devem ser fixados pelos autores no dia 1, das 8h00 às 9h00, e retirados no dia 3, das 12h00 às 13h00.',
                'O pôster deve ter 90 cm de largura por 120 cm de altura.'
              ] },
              { t: 'Simpósio satélite', f: [
                'O simpósio satélite da Lumivia tem 300 lugares, com entrada por ordem de chegada e crachá.',
                'Quem participa do simpósio satélite da Lumivia recebe uma lunch box na entrada do Auditório Atlas.'
              ] }
            ]
          }
        ]
      },
      {
        id: 'expositor',
        titulo: 'Manual do expositor',
        resumo: 'Montagem, regras, energia, credenciais e desmontagem',
        paginas: [
          {
            titulo: 'Montagem dos estandes',
            blocos: [
              { f: [
                'A montagem dos estandes acontece em 12 de outubro, das 8h00 às 22h00, e em 13 de outubro, das 8h00 às 18h00.',
                'Todos os estandes devem estar prontos e limpos até as 18h00 de 13 de outubro.',
                'A vistoria da organização acontece em 13 de outubro, das 18h00 às 20h00.',
                'O projeto do estande deve ser enviado para aprovação até 15 de setembro de 2027.'
              ] },
              { t: 'Segurança na montagem', f: [
                'Durante a montagem é obrigatório usar calçado fechado, e capacete para quem trabalha em altura.',
                'Estandes com piso elevado precisam de rampa de acesso.',
                'É proibido pintar, lixar ou serrar dentro do Pavilhão de Exposições.'
              ] }
            ]
          },
          {
            titulo: 'Carga e descarga',
            blocos: [
              { f: [
                'A carga e a descarga de materiais são feitas pela doca 2, com entrada pelo portão B.',
                'Cada veículo pode ficar na doca por até 40 minutos.',
                'O horário de doca deve ser agendado no portal do expositor com pelo menos 2 dias de antecedência.',
                'Durante o congresso, a reposição de materiais no estande só pode ser feita das 7h00 às 8h30.',
                'O elevador de carga leva até 1.000 kg por viagem.',
                'Carrinhos de transporte podem ser emprestados na doca 2, com a credencial de expositor ou de montador.',
                'A organização não recebe nem guarda mercadorias em nome do expositor.'
              ] }
            ]
          },
          {
            titulo: 'Regras do estande',
            blocos: [
              { f: [
                'A altura máxima do estande é de 3,5 metros.',
                'O som do estande não pode passar de 75 decibéis, medidos no corredor.',
                'É proibido bloquear corredores com móveis, totens ou filas.',
                'A distribuição de alimentos e bebidas no estande precisa de autorização da organização, pedida até 30 de setembro.',
                'Brindes podem ser entregues somente dentro do estande.',
                'A entrega de material sobre medicamentos é permitida somente para profissionais de saúde, identificados pelo crachá.',
                'Balões com gás, velas e máquinas de fumaça são proibidos.',
                'A limpeza dos corredores é feita pela organização, e a limpeza interna do estande é feita pelo expositor.'
              ] }
            ]
          },
          {
            titulo: 'Energia e internet',
            blocos: [
              { t: 'Energia', f: [
                'Cada estande recebe um ponto de energia de 220 volts com 2 kVA, já incluído no contrato.',
                'Energia adicional deve ser pedida no portal do expositor até 30 de setembro.',
                'A energia dos estandes é ligada 1 hora antes da abertura do Pavilhão e desligada 30 minutos depois do fechamento.',
                'Equipamentos que precisam ficar ligados à noite, como geladeiras, exigem um ponto de energia 24 horas, pedido à parte.',
                'É proibido usar extensões e adaptadores trazidos de fora sem a vistoria do eletricista da organização.'
              ] },
              { t: 'Internet', f: [
                'A internet por cabo para o estande é opcional e deve ser pedida no portal do expositor até 30 de setembro.',
                'O Wi-Fi gratuito do congresso não é indicado para demonstrações de produto no estande.'
              ] }
            ]
          },
          {
            titulo: 'Credenciais do expositor',
            blocos: [
              { f: [
                'Cada estande recebe 4 credenciais de expositor para cada 9 metros quadrados.',
                'As credenciais de expositor são retiradas no balcão de expositores, no Foyer, a partir das 14h00 de 13 de outubro.',
                'Credenciais extras de expositor podem ser pedidas no portal do expositor até 5 de outubro.',
                'A credencial de montador vale somente nos dias de montagem e de desmontagem.',
                'A credencial de expositor dá acesso ao Pavilhão de Exposições, mas não às sessões científicas.',
                'A credencial é pessoal e não pode ser emprestada.'
              ] }
            ]
          },
          {
            titulo: 'Funcionamento e desmontagem',
            blocos: [
              { t: 'Funcionamento da exposição', f: [
                'O Pavilhão de Exposições abre ao público às 9h00 nos três dias e fecha às 20h00 no dia 1, às 18h30 no dia 2 e às 13h00 no dia 3.',
                'Os expositores podem entrar no Pavilhão 1 hora antes da abertura ao público.',
                'Cada estande deve ter pelo menos uma pessoa da equipe durante todo o horário de funcionamento.'
              ] },
              { t: 'Desmontagem', f: [
                'A desmontagem dos estandes acontece em 16 de outubro, das 14h00 às 22h00, e em 17 de outubro, das 8h00 às 12h00.',
                'É proibido começar a desmontagem antes das 13h00 do dia 3.',
                'Materiais deixados no Pavilhão depois das 12h00 de 17 de outubro são descartados.'
              ] }
            ]
          }
        ]
      },
      {
        id: 'participante',
        titulo: 'Guia do participante',
        resumo: 'Credenciamento, certificados, café, Wi-Fi e serviços',
        paginas: [
          {
            titulo: 'Credenciamento',
            blocos: [
              { f: [
                'O credenciamento fica no Foyer, no piso térreo do Centro de Convenções Horizonte.',
                'O credenciamento abre às 7h00 no dia 1 e às 8h00 nos dias 2 e 3.',
                'O credenciamento fecha às 17h00 nos dias 1 e 2 e às 11h00 no dia 3.',
                'Para retirar o crachá, leve um documento com foto e o código QR enviado por e-mail na confirmação da inscrição.',
                'O uso do crachá é obrigatório em todas as áreas do congresso.',
                'A segunda via do crachá é feita no balcão de credenciamento, com documento com foto.',
                'Estudantes devem apresentar o comprovante de matrícula para retirar o crachá.'
              ] }
            ]
          },
          {
            titulo: 'Certificados',
            blocos: [
              { f: [
                'O certificado de participação é digital e fica disponível na área do participante, no site do congresso, a partir de 26 de outubro de 2027.',
                'Para receber o certificado de participação é preciso ter presença registrada em pelo menos dois dias do congresso.',
                'A presença é registrada pela leitura do crachá na entrada das salas.',
                'As oficinas práticas têm certificado próprio, enviado por e-mail em até 15 dias depois do congresso.',
                'Os autores de pôsteres recebem o certificado de apresentação na área do participante, junto com o certificado de participação.',
                'Não há certificado impresso.'
              ] }
            ]
          },
          {
            titulo: 'Alimentação',
            blocos: [
              { f: [
                'Os coffee breaks (intervalos com café) acontecem das 10h00 às 10h30 e das 15h30 às 16h00, no Foyer e no Pavilhão de Exposições.',
                'No dia 3 há somente o coffee break da manhã, das 10h00 às 10h30.',
                'O intervalo de almoço é das 12h30 às 14h00 nos dias 1 e 2.',
                'O almoço não está incluído na inscrição.',
                'A praça de alimentação fica no fundo do Pavilhão de Exposições e funciona das 11h30 às 15h00.',
                'Há opções vegetarianas e sem glúten nos coffee breaks, identificadas por placas.',
                'Há bebedouros no Foyer e ao lado de cada sala.'
              ] }
            ]
          },
          {
            titulo: 'Wi-Fi e recarga de celular',
            blocos: [
              { f: [
                'A rede Wi-Fi gratuita do congresso se chama Vertice2027.',
                'A senha do Wi-Fi é cardio2027.',
                'O Wi-Fi funciona no Foyer, nas salas e no Pavilhão de Exposições.',
                'O Wi-Fi é indicado para mensagens e e-mail, e não para transmissão de vídeo.',
                'Há pontos de recarga de celular no Foyer e na praça de alimentação.',
                'O balcão de informações empresta carregadores de celular, com o crachá como garantia.'
              ] }
            ]
          },
          {
            titulo: 'Acessibilidade',
            blocos: [
              { f: [
                'Todas as salas têm acesso por rampa ou elevador.',
                'O Auditório Atlas tem lugares reservados para pessoas em cadeira de rodas na primeira fila.',
                'As conferências do Auditório Atlas têm intérprete de Libras.',
                'Cadeiras de rodas podem ser emprestadas no balcão de informações, no Foyer.',
                'Há banheiros acessíveis no piso térreo e no piso 1.',
                'A sala de amamentação fica no piso 1, ao lado da Sala Boreal.',
                'A sala de descanso, um espaço silencioso para quem precisa de uma pausa, fica no piso 1, ao lado da Sala Delta.',
                'Cães-guia são bem-vindos em todas as áreas do congresso.'
              ] }
            ]
          },
          {
            titulo: 'Achados e perdidos e outros serviços',
            blocos: [
              { t: 'Achados e perdidos', f: [
                'Os achados e perdidos ficam no balcão de informações, no Foyer, das 8h00 às 18h00.',
                'Objetos encontrados devem ser entregues no balcão de informações.',
                'Depois do congresso, os objetos não retirados ficam guardados pela organização por 30 dias.'
              ] },
              { t: 'Outros serviços', f: [
                'O balcão de informações fica no Foyer e funciona das 7h00 às 18h30.',
                'O guarda-volumes fica ao lado do credenciamento, é gratuito e funciona das 7h00 até 30 minutos depois do fim das atividades de cada dia.',
                'O guarda-volumes não aceita malas grandes nem aparelhos eletrônicos.',
                'O posto médico fica no piso térreo, ao lado do Auditório Atlas.'
              ] }
            ]
          }
        ]
      }
    ]
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = BASE;
  else root.BASE = BASE;
})(typeof window !== 'undefined' ? window : this);
