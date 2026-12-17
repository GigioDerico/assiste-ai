# E-mails do Assiste Aí

HTML pronto para e-mail (tabelas e estilos na linha), no tema Neutro.

- **convite.html**: enviado pelo próprio app (Edge Function do Supabase + um serviço de e-mail). Troque as marcas {{nome}}, {{quem_convidou}}, {{recado}}, {{tipo}}, {{validade}}, {{email}} e {{link}} antes de enviar. O link leva à tela de criar senha; a validade de 7 dias fica guardada na tabela de convites.
- **senha-nova.html**: cole em Supabase > Authentication > Emails > Reset Password. Usa {{ .ConfirmationURL }}, que deve levar à tela de criar senha no modo Senha nova.
- **link-de-acesso.html**: cole em Supabase > Authentication > Emails > Magic Link. Usa {{ .ConfirmationURL }}. É a opção de entrar sem senha.

Se o recado vier vazio, tire o bloco do recado do convite.
