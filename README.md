<<<<<<< HEAD
# TrueMarket
=======
# Bot Discord do TrueMMO - Versão Node.js

Um bot do Discord em JavaScript (Node.js) feito para buscar itens no mercado da API do TrueMMO e gerar relatórios. O bot informa:
1. As lojas abertas vendendo o item (com preço e quantidade).
2. As últimas transações do item publicadas na loja.
3. Um **Gráfico em Linha** anexado automaticamente mostrando o histórico de variação do preço do item em Zeny. (O gráfico é gerado sem dependência pesada conectando à API do QuickChart).

## Pré-requisitos
Certifique-se de que de que tenha instalado no seu Windows ou Servidor:
- **Node.js** (Versão 18.x LTS ou superior)
- Você pode baixar gratuitamente pelo site oficial: [nodejs.org](https://nodejs.org/pt-br/)

## Como Usar / Instalar?

**1.** Após instalar ou caso já possua o Node.js, abra o Terminal do Windows (Prompt de Comando ou PowerShell) na pasta do seu projeto e clone as dependências usando NPM:
```powershell
npm install
```

**2.** Abra o arquivo `.env` da raiz (crie se não existir) e cole o `Token do seu Bot do Discord` gerado lá no [Discord Developer Portal](https://discord.com/developers/applications). O arquivo deverá ficar neste modelo:
```env
DISCORD_TOKEN=MTE5OTkzODI4NDk... (resto do seu token)
```

**3.** Finalmente, inicie o bot executando:
```powershell
npm start
```
*(ou se preferir:* `node index.js`*)*

## Comandos do Bot
Ele possui o prefixo padrão `!`.
* **`!buscar <ID>`**
  * *Exemplo d uso:* `!buscar 909` (busca lojinhas online vendendo *Jellopy*)
>>>>>>> 30a74aa (Truemarket Discord Bot)
