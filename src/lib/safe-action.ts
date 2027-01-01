/** 보내는 도중 인터넷이 끊기거나 사이트가 새로 배포돼도 화면이 오류 페이지로 바뀌지 않게 한다. 적은 내용은 그대로 남는다. */
export const safely =
  <S extends { status: string }>(action: (prev: S, fd: FormData) => Promise<S>, message = "Your message was not sent. Please check your internet connection and try again, or contact us on WhatsApp.") =>
  async (prev: S, fd: FormData): Promise<S> => {
    try {
      return await action(prev, fd);
    } catch {
      const values = Object.fromEntries([...fd].filter((e): e is [string, string] => typeof e[1] === "string"));
      return { status: "error", message, values } as unknown as S;
    }
  };
