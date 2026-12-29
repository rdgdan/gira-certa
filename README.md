# Gira Certa

Giras, festas, estudos e faxinas do terreiro, com escalas, equipe, repetição de datas, envio por WhatsApp, lembrete na agenda do celular e PDF. Feito para o celular (PWA).

## Uso
- Toque em **Novo** para cadastrar uma atividade e montar a escala.
- **Enviar PDF** compartilha o documento, com o nome e a data do evento no arquivo. Em **Mais**: baixar PDF, enviar em texto, lembrete na agenda do celular, duplicar e excluir.
- Em **Cargos**, adicione, renomeie ou exclua os cargos da casa. Marque quem tem cada um ali ou em **Equipe**. Na escala, ao escolher o cargo aparecem só as pessoas dele, com quem está há mais tempo sem fazer na frente.
- Uma atividade nova já vem com o horário e o local da última do mesmo tipo.
- Passado um mês sem **backup**, o app lembra de salvar.
- Em **Ajustes**, o **recado da casa** sai em todos os PDFs, e dá para escolher o tema claro, escuro ou automático.
- Na escala, **Usar a última escala** copia a da atividade anterior do mesmo tipo.
- No Android: abra no Chrome → menu → **Instalar app**.

## Onde ficam os dados
Os cadastros ficam **somente no aparelho** de quem digitou. Para passar para outro aparelho,
use **Salvar backup** e **Importar backup** (exclusões não são propagadas).
Não envie backups para este repositório: eles têm nomes de pessoas.

## Desenvolvimento
    npm install
    npm run dev
    npm test
    npm run build

## Publicação
https://rdgdan.github.io/gira-certa/

Cada envio para a branch `main` testa, compila e publica sozinho. O site não leva nenhum cadastro.
