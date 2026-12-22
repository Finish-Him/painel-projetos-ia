/** O bundler troca a imagem pelo endereço dela. */
declare module "*.svg" {
  const endereco: string;
  export default endereco;
}
