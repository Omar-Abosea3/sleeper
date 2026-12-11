import { json } from 'node:stream/consumers';

describe('Reservations', () => {
  let jwt: string;
  beforeAll(async () => {
    const user = {
      email: 'omarabosrea1618@gmail.com',
      password: 'Strongpassword123@#',
    };
    await fetch('http://auth:3001/users', {
      method: 'POST',
      body: JSON.stringify(user),
      headers: {
        'Content-Type': 'application/json',
      },
    });
    const response = await fetch('http://auth:3001/auth/login', {
      method: 'POST',
      body: JSON.stringify(user),
      headers: {
        'Content-Type': 'application/json',
        Authentication: jwt,
      },
    });
    jwt = await response.text();
    console.log(jwt);
  });

  test('Create & Get', async () => {
    const createdReservation = await createReservation();
    const responseGet = await fetch(`http://reservations:3000/reservations/${createdReservation._id}`, {
      headers:{
        Authentication: jwt,
      }
    });
    const reservation = await responseGet.json();
    expect(createdReservation).toEqual(reservation);
  });

  const createReservation = async () => {
    const responseCreate = await fetch('http://reservations:3000/reservations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authentication: jwt,
      },
      body: JSON.stringify({
        startDate: '12/22/2022',
        endDate: '12/30/2022',
        placeId: '65445',
        invoiceId: '485685',
        charge: {
          card: {
            cvc: '412',
            exp_month: 12,
            exp_year: 2027,
            number: '4242 4242 4242 4242',
          },
          amount: 5,
        },
      }),
    });
    expect(responseCreate.ok).toBeTruthy();
    return responseCreate.json();
  }
});
