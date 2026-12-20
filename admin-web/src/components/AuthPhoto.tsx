export function AuthPhoto() {
  return (
    <div className="ma-login-photo">
      <img src="/images/studio.webp" alt="" />
      <div className="ma-login-brand" role="img" aria-label="Mãe Atleta">
        <span className="ma-login-monogram" aria-hidden="true" />
        <span aria-hidden="true">Mãe Atleta</span>
      </div>
      <div className="ma-login-message" aria-hidden="true">
        Seu ritmo.<br />
        <em>Sua força.</em>
      </div>
    </div>
  )
}
